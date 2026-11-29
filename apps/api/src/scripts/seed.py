"""
Idempotent database seed script for TaskFlow v2.

Run via:
  pnpm db:seed
or from apps/api:
  uv run python -m src.scripts.seed
"""

import asyncio
from datetime import UTC, datetime, timedelta
from typing import TypedDict

from prisma import Json, enums

from src.core.database import connect_db, db, disconnect_db
from src.core.security import hash_password


class SampleBoardSpec(TypedDict):
    title: str
    description: str
    color: str
    owner_id: str
    members: list[tuple[str, str]]
    labels: list[tuple[str, str]]
    tasks: list[tuple[str, str, enums.TaskPriority, int, str, int]]

PERMISSIONS: list[tuple[str, str]] = [
    ("board:create", "Create boards"),
    ("board:update", "Update board details"),
    ("board:delete", "Delete boards"),
    ("board:view", "View board and tasks"),
    ("member:invite", "Invite board members"),
    ("member:remove", "Remove board members"),
    ("member:update_role", "Change member roles"),
    ("column:create", "Create columns"),
    ("column:update", "Update columns"),
    ("column:delete", "Delete columns"),
    ("column:reorder", "Reorder columns"),
    ("task:create", "Create tasks"),
    ("task:update", "Update tasks"),
    ("task:delete", "Delete tasks"),
    ("task:move", "Move tasks across columns"),
    ("task:assign", "Assign tasks to members"),
    ("label:create", "Create labels"),
    ("label:update", "Update labels"),
    ("label:delete", "Delete labels"),
    ("comment:create", "Create comments"),
    ("comment:update", "Update comments"),
    ("comment:delete", "Delete comments"),
    ("attachment:upload", "Upload attachments"),
    ("attachment:delete", "Delete attachments"),
    ("ai:generate", "Generate AI tasks"),
    ("ai:insights", "View AI sprint insights"),
    ("analytics:view", "View board activity and analytics"),
    ("audit:view", "View audit logs"),
]

ROLE_DEFINITIONS: dict[str, tuple[str, bool, list[str]]] = {
    "owner": ("Board owner with full permissions", False, [p[0] for p in PERMISSIONS]),
    "admin": (
        "Board administrator",
        False,
        [p[0] for p in PERMISSIONS if p[0] != "board:delete"],
    ),
    "editor": (
        "Board editor who can create and manage tasks",
        True,
        [
            "board:view",
            "task:create",
            "task:update",
            "task:move",
            "task:assign",
            "column:create",
            "column:update",
            "column:reorder",
            "label:create",
            "label:update",
            "comment:create",
            "comment:update",
            "attachment:upload",
            "ai:generate",
            "analytics:view",
        ],
    ),
    "viewer": (
        "Read-only board member with commenting rights",
        False,
        ["board:view", "comment:create", "analytics:view"],
    ),
}

DEMO_USERS = [
    ("Alex Rivera", "alex@timetoprogram.com", "Test@1234"),
    ("Maya Chen", "maya@timetoprogram.com", "Test@1234"),
    ("Diego Santos", "diego@timetoprogram.com", "Test@1234"),
    ("Priya Nair", "priya@timetoprogram.com", "Test@1234"),
]


async def seed_rbac() -> dict[str, str]:
    """Ensure all default roles and permissions exist; return {role_name: role_id}."""
    perm_ids: dict[str, str] = {}
    for action, description in PERMISSIONS:
        perm = await db.permission.upsert(
            where={"action": action},
            data={
                "create": {"action": action, "description": description},
                "update": {"description": description},
            },
        )
        perm_ids[action] = perm.id

    role_ids: dict[str, str] = {}
    for role_name, (description, is_default, actions) in ROLE_DEFINITIONS.items():
        role = await db.role.upsert(
            where={"name": role_name},
            data={
                "create": {
                    "name": role_name,
                    "description": description,
                    "is_default": is_default,
                },
                "update": {"description": description, "is_default": is_default},
            },
        )
        role_ids[role_name] = role.id

        for action in actions:
            pid = perm_ids[action]
            existing = await db.rolepermission.find_unique(
                where={"role_id_permission_id": {"role_id": role.id, "permission_id": pid}}
            )
            if not existing:
                await db.rolepermission.create(data={"role_id": role.id, "permission_id": pid})

    return role_ids


async def seed_users() -> dict[str, str]:
    """Ensure demo team users exist; return {email: user_id}."""
    user_ids: dict[str, str] = {}
    for name, email, password in DEMO_USERS:
        existing = await db.user.find_unique(where={"email": email})
        if existing:
            user_ids[email] = existing.id
            continue

        created = await db.user.create(
            data={
                "name": name,
                "email": email,
                "password_hash": hash_password(password),
                "is_email_verified": True,
            }
        )
        user_ids[email] = created.id
    return user_ids


async def seed_sample_workspace(user_ids: dict[str, str], role_ids: dict[str, str]) -> None:
    """Seed realistic sample boards if the demo user has no boards yet."""
    alex_id = user_ids["alex@timetoprogram.com"]
    maya_id = user_ids["maya@timetoprogram.com"]
    diego_id = user_ids["diego@timetoprogram.com"]
    priya_id = user_ids["priya@timetoprogram.com"]

    existing_boards = await db.board.find_many(where={"owner_id": alex_id, "deleted_at": None})
    if any(b.title == "Product Roadmap" for b in existing_boards):
        # Clean up partial run if tasks were not yet created on Product Roadmap
        roadmap = next(b for b in existing_boards if b.title == "Product Roadmap")
        act_count = await db.activity.count(where={"board_id": roadmap.id})
        if act_count > 0:
            print(f"Skipping sample boards — demo user already has {len(existing_boards)} board(s).")
            return
        await db.board.delete(where={"id": roadmap.id})
    elif existing_boards:
        print(f"Skipping sample boards — demo user already has {len(existing_boards)} board(s).")
        return

    now = datetime.now(UTC)

    sample_boards: list[SampleBoardSpec] = [
        {
            "title": "Product Roadmap",
            "description": "Quarterly planning, OKRs and feature prioritization.",
            "color": "#2f8159",
            "owner_id": alex_id,
            "members": [(maya_id, "admin"), (diego_id, "editor"), (priya_id, "editor")],
            "labels": [("Design", "#0ea5e9"), ("Backend", "#2f8159"), ("Urgent", "#e11d48")],
            "tasks": [
                ("Define Q3 OKRs", "Align engineering and product targets for the upcoming quarter.", enums.TaskPriority.high, 0, alex_id, 2),
                ("Wire real-time board sync", "Broadcast task moves and edits over Socket.IO.", enums.TaskPriority.urgent, 1, maya_id, 1),
                ("Integrate Gemini task generation", "Use structured JSON output for backlog drafting.", enums.TaskPriority.high, 1, alex_id, 4),
                ("Run security & RBAC review", "Audit board membership guards across API routes.", enums.TaskPriority.medium, 2, diego_id, 6),
                ("Set up PostgreSQL migrations", "Apply initial Prisma schema to local Postgres.", enums.TaskPriority.medium, 3, priya_id, -1),
            ],
        },
        {
            "title": "Mobile App Launch",
            "description": "Ship the iOS & Android apps to the stores.",
            "color": "#c26a45",
            "owner_id": alex_id,
            "members": [(maya_id, "editor"), (priya_id, "viewer")],
            "labels": [("iOS", "#6366f1"), ("QA", "#d97706")],
            "tasks": [
                ("App store listing assets", "Prepare screenshots and release notes.", enums.TaskPriority.medium, 0, maya_id, 5),
                ("Push notification permissions", "Test APNs and FCM token registration flow.", enums.TaskPriority.high, 1, alex_id, 3),
                ("Release checklist sign-off", "Verify crash reporting and analytics events.", enums.TaskPriority.low, 3, priya_id, -2),
            ],
        },
    ]

    column_titles = ["Todo", "In Progress", "Review", "Done"]

    for b_def in sample_boards:
        board = await db.board.create(
            data={
                "title": b_def["title"],
                "description": b_def["description"],
                "color": b_def["color"],
                "owner_id": b_def["owner_id"],
            }
        )

        await db.boardmember.create(
            data={"board_id": board.id, "user_id": b_def["owner_id"], "role_id": role_ids["owner"]}
        )
        for member_id, role_name in b_def["members"]:
            await db.boardmember.create(
                data={"board_id": board.id, "user_id": member_id, "role_id": role_ids[role_name]}
            )

        cols = []
        for idx, col_title in enumerate(column_titles):
            col = await db.column.create(
                data={"board_id": board.id, "title": col_title, "position": float(idx)}
            )
            cols.append(col)

        labels = []
        for label_name, label_color in b_def["labels"]:
            lbl = await db.label.create(
                data={"board_id": board.id, "name": label_name, "color": label_color}
            )
            labels.append(lbl)

        for idx, (title, desc, priority, col_idx, assignee_id, due_days) in enumerate(b_def["tasks"]):
            task = await db.task.create(
                data={
                    "board_id": board.id,
                    "column_id": cols[col_idx].id,
                    "title": title,
                    "description": desc,
                    "priority": priority,
                    "assignee_id": assignee_id,
                    "due_date": now + timedelta(days=due_days),
                    "position": float(idx),
                    "created_by": b_def["owner_id"],
                }
            )
            if labels:
                await db.tasklabel.create(
                    data={"task_id": task.id, "label_id": labels[idx % len(labels)].id}
                )
            await db.activity.create(
                data={
                    "board_id": board.id,
                    "user_id": b_def["owner_id"],
                    "action": "task.created",
                    "message": f'Created task "{title}"',
                    "metadata": Json({"task_id": task.id}),
                }
            )

    await db.notification.create(
        data={
            "user_id": alex_id,
            "type": enums.NotificationType.system,
            "title": "Welcome to TaskFlow v2",
            "message": "Your PostgreSQL database has been seeded with sample boards and tasks.",
        }
    )


async def main() -> None:
    await connect_db()
    try:
        role_ids = await seed_rbac()
        user_ids = await seed_users()
        await seed_sample_workspace(user_ids, role_ids)
        print("Database seed completed successfully.")
    finally:
        await disconnect_db()


if __name__ == "__main__":
    asyncio.run(main())
