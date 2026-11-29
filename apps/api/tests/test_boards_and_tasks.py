"""
Integration tests for Boards, Columns, Tasks, Labels, Comments, Search, and RBAC boundaries.
"""

import httpx


async def test_board_task_column_label_comment_search_flow(
    client: httpx.AsyncClient, user_factory
) -> None:
    owner = await user_factory(name="Board Owner")
    editor = await user_factory(name="Board Editor")

    # Create board
    b_res = await client.post(
        "/api/v1/boards",
        headers=owner["headers"],
        json={"title": "Alpha Launch", "description": "Core release board", "color": "#2f8159"},
    )
    assert b_res.status_code == 201, b_res.text
    detail = b_res.json()
    board_id = detail["board"]["id"]
    user_factory.track_board(board_id)

    assert len(detail["columns"]) == 4
    col_todo = detail["columns"][0]["id"]
    col_done = detail["columns"][3]["id"]

    # Invite editor
    inv_res = await client.post(
        f"/api/v1/boards/{board_id}/members",
        headers=owner["headers"],
        json={"email": editor["email"], "role": "editor"},
    )
    assert inv_res.status_code == 201
    assert inv_res.json()["role"] == "editor"

    # Create label
    lbl_res = await client.post(
        f"/api/v1/boards/{board_id}/labels",
        headers=editor["headers"],
        json={"name": "Backend", "color": "#2f8159"},
    )
    assert lbl_res.status_code == 201
    label_id = lbl_res.json()["id"]

    # Create task assigned to editor with label
    t_res = await client.post(
        f"/api/v1/boards/{board_id}/tasks",
        headers=owner["headers"],
        json={
            "title": "Implement Prisma health check",
            "description": "Verify query engine readiness",
            "priority": "high",
            "column_id": col_todo,
            "assignee_id": editor["user"]["id"],
            "due_date": "2026-12-15T00:00:00Z",
            "label_ids": [label_id],
        },
    )
    assert t_res.status_code == 201, t_res.text
    task = t_res.json()
    task_id = task["id"]
    assert task["assignee_name"] == "Board Editor"
    assert len(task["labels"]) == 1

    # Update task to explicitly clear assignee_id and due_date via null
    upd_res = await client.patch(
        f"/api/v1/tasks/{task_id}",
        headers=editor["headers"],
        json={"assignee_id": None, "due_date": None, "priority": "urgent"},
    )
    assert upd_res.status_code == 200, upd_res.text
    assert upd_res.json()["assignee_id"] is None
    assert upd_res.json()["due_date"] is None
    assert upd_res.json()["priority"] == "urgent"

    # Move task to Done column
    move_res = await client.post(
        f"/api/v1/tasks/{task_id}/move",
        headers=editor["headers"],
        json={"column_id": col_done, "position": 0.0},
    )
    assert move_res.status_code == 200
    assert move_res.json()["column_id"] == col_done

    # Create and list comment
    c_res = await client.post(
        f"/api/v1/tasks/{task_id}/comments",
        headers=editor["headers"],
        json={"body": "Verified PostgreSQL pool behavior"},
    )
    assert c_res.status_code == 201
    comment_id = c_res.json()["id"]

    # Search finds board, task, and comment
    s_res = await client.get("/api/v1/search?q=Prisma", headers=editor["headers"])
    assert s_res.status_code == 200
    assert any(t["id"] == task_id for t in s_res.json()["tasks"])

    c_search = await client.get("/api/v1/search?q=PostgreSQL", headers=editor["headers"])
    assert c_search.status_code == 200
    assert any(c["id"] == comment_id for c in c_search.json()["comments"])

    # Activity feed has recorded task & comment events
    act_res = await client.get(f"/api/v1/boards/{board_id}/activity", headers=owner["headers"])
    assert act_res.status_code == 200
    assert len(act_res.json()) >= 4

    # Detach label and delete task
    det_res = await client.delete(
        f"/api/v1/tasks/{task_id}/labels/{label_id}", headers=editor["headers"]
    )
    assert det_res.status_code == 204

    del_res = await client.delete(f"/api/v1/tasks/{task_id}", headers=owner["headers"])
    assert del_res.status_code == 204


async def test_idor_and_rbac_enforcement(client: httpx.AsyncClient, user_factory) -> None:
    owner = await user_factory(name="Owner")
    viewer = await user_factory(name="Viewer")
    outsider = await user_factory(name="Outsider")

    b_res = await client.post(
        "/api/v1/boards",
        headers=owner["headers"],
        json={"title": "Private Security Board"},
    )
    assert b_res.status_code == 201
    board = b_res.json()
    board_id = board["board"]["id"]
    col_id = board["columns"][0]["id"]
    col2_id = board["columns"][1]["id"]
    user_factory.track_board(board_id)

    task_res = await client.post(
        f"/api/v1/boards/{board_id}/tasks",
        headers=owner["headers"],
        json={"title": "Secret Task", "column_id": col_id},
    )
    assert task_res.status_code == 201
    task_id = task_res.json()["id"]

    await client.post(
        f"/api/v1/boards/{board_id}/members",
        headers=owner["headers"],
        json={"email": viewer["email"], "role": "viewer"},
    )

    # Outsider blocked from reading or mutating any board/task/column/comment/search
    assert (await client.get(f"/api/v1/boards/{board_id}", headers=outsider["headers"])).status_code == 403
    assert (
        await client.patch(
            f"/api/v1/tasks/{task_id}",
            headers=outsider["headers"],
            json={"title": "Hacked"},
        )
    ).status_code == 403
    assert (
        await client.post(
            f"/api/v1/tasks/{task_id}/move",
            headers=outsider["headers"],
            json={"column_id": col2_id, "position": 0},
        )
    ).status_code == 403
    assert (
        await client.delete(f"/api/v1/tasks/{task_id}", headers=outsider["headers"])
    ).status_code == 403
    assert (
        await client.patch(
            f"/api/v1/columns/{col_id}",
            headers=outsider["headers"],
            json={"title": "Hacked Col"},
        )
    ).status_code == 403
    assert (
        await client.get(f"/api/v1/tasks/{task_id}/comments", headers=outsider["headers"])
    ).status_code == 403

    outsider_search = await client.get("/api/v1/search?q=Secret", headers=outsider["headers"])
    assert outsider_search.status_code == 200
    assert outsider_search.json()["tasks"] == []

    # Viewer can read board & comment, but cannot mutate tasks, columns, or labels
    assert (await client.get(f"/api/v1/boards/{board_id}", headers=viewer["headers"])).status_code == 200
    assert (
        await client.post(
            f"/api/v1/tasks/{task_id}/comments",
            headers=viewer["headers"],
            json={"body": "Viewer comment"},
        )
    ).status_code == 201
    assert (
        await client.post(
            f"/api/v1/boards/{board_id}/tasks",
            headers=viewer["headers"],
            json={"title": "Blocked task", "column_id": col_id},
        )
    ).status_code == 403
    assert (
        await client.patch(
            f"/api/v1/tasks/{task_id}",
            headers=viewer["headers"],
            json={"title": "Blocked edit"},
        )
    ).status_code == 403
    assert (
        await client.post(
            f"/api/v1/boards/{board_id}/columns",
            headers=viewer["headers"],
            json={"title": "Blocked column"},
        )
    ).status_code == 403
