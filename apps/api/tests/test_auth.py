"""
Integration tests for Auth & Users endpoints.
"""

import httpx


async def test_register_login_me_and_duplicate_conflict(
    client: httpx.AsyncClient, user_factory
) -> None:
    created = await user_factory(name="Ada Lovelace")

    # /me returns the registered user
    me_res = await client.get("/api/v1/auth/me", headers=created["headers"])
    assert me_res.status_code == 200
    assert me_res.json()["email"] == created["email"]
    assert me_res.json()["name"] == "Ada Lovelace"

    # Duplicate email returns 409 Conflict
    dup_res = await client.post(
        "/api/v1/auth/register",
        json={"name": "Ada 2", "email": created["email"], "password": "Password@123"},
    )
    assert dup_res.status_code == 409
    assert dup_res.json()["error"]["code"] == "CONFLICT"

    # Login succeeds with right password and fails with wrong password
    ok_res = await client.post(
        "/api/v1/auth/login",
        json={"email": created["email"], "password": created["password"]},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["tokens"]["access_token"]

    bad_res = await client.post(
        "/api/v1/auth/login",
        json={"email": created["email"], "password": "WrongPassword!"},
    )
    assert bad_res.status_code == 401


async def test_refresh_token_rotation_and_reuse_detection(
    client: httpx.AsyncClient, user_factory
) -> None:
    created = await user_factory()
    first_refresh = created["tokens"]["refresh_token"]

    # Rotate refresh token
    r1 = await client.post("/api/v1/auth/refresh", json={"refresh_token": first_refresh})
    assert r1.status_code == 200
    second_refresh = r1.json()["refresh_token"]
    assert second_refresh != first_refresh

    # Reusing already-rotated first refresh token triggers family revocation
    reuse = await client.post("/api/v1/auth/refresh", json={"refresh_token": first_refresh})
    assert reuse.status_code == 401

    # Even the previously valid second refresh token in the same family is now revoked
    r2 = await client.post("/api/v1/auth/refresh", json={"refresh_token": second_refresh})
    assert r2.status_code == 401

    # Garbage refresh token returns 401 (never 500)
    bad = await client.post("/api/v1/auth/refresh", json={"refresh_token": "not-a-jwt"})
    assert bad.status_code == 401


async def test_logout_and_users_profile_password_update(
    client: httpx.AsyncClient, user_factory
) -> None:
    created = await user_factory(name="Grace Hopper")

    # Update profile
    patch_res = await client.patch(
        "/api/v1/users/me",
        headers=created["headers"],
        json={"name": "Rear Admiral Grace"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["name"] == "Rear Admiral Grace"

    # Change password
    pw_res = await client.post(
        "/api/v1/users/me/password",
        headers=created["headers"],
        json={"current_password": created["password"], "new_password": "NewPassword@456"},
    )
    assert pw_res.status_code == 204

    # Old password fails, new password succeeds
    old_login = await client.post(
        "/api/v1/auth/login",
        json={"email": created["email"], "password": created["password"]},
    )
    assert old_login.status_code == 401

    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": created["email"], "password": "NewPassword@456"},
    )
    assert new_login.status_code == 200

    # Logout revokes refresh token
    new_refresh = new_login.json()["tokens"]["refresh_token"]
    logout_res = await client.post("/api/v1/auth/logout", json={"refresh_token": new_refresh})
    assert logout_res.status_code == 204
    assert (
        await client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
    ).status_code == 401
