"""
Board Members — Invite, list, update role, and remove members.
"""

from typing import Any, Literal

from fastapi import APIRouter, Depends
from prisma.models import Role as RoleModel
from pydantic import BaseModel, EmailStr

from src.core.database import db
from src.core.dependencies import get_current_user, require_board_admin, require_board_member
from src.core.exceptions import BadRequest, Conflict, NotFound
from src.modules.boards.schemas import MemberResponse
from src.sockets.server import emit_to_board

BoardInviteRole = Literal["admin", "editor", "viewer"]


class InviteRequest(BaseModel):
    email: EmailStr
    role: BoardInviteRole = "editor"


class MemberRoleUpdate(BaseModel):
    role: BoardInviteRole


async def _get_or_create_role(role_name: str) -> RoleModel:
    role = await db.role.find_first(where={"name": role_name})
    if not role:
        role = await db.role.create(
            data={
                "name": role_name,
                "description": f"Board {role_name}",
                "is_default": role_name == "editor",
            }
        )
    return role


async def list_members(board_id: str) -> list[MemberResponse]:
    members = await db.boardmember.find_many(
        where={"board_id": board_id},
        include={"user": True, "role": True},
    )
    return [
        MemberResponse(
            id=m.user.id,
            name=m.user.name,
            email=m.user.email,
            avatar_url=m.user.avatar_url,
            role=m.role.name if m.role else "editor",
        )
        for m in members
        if m.user
    ]


async def invite_member(board_id: str, email: str, role_name: str = "editor") -> MemberResponse:
    user = await db.user.find_unique(where={"email": email})
    if not user:
        raise NotFound("User", detail=f"No user found with email {email}")

    existing = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user.id}}
    )
    if existing:
        raise Conflict("User is already a member of this board")

    role = await _get_or_create_role(role_name)

    await db.boardmember.create(
        data={"board_id": board_id, "user_id": user.id, "role_id": role.id}
    )

    member = MemberResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        avatar_url=user.avatar_url,
        role=role.name,
    )
    await emit_to_board(board_id, "member:joined", {"board_id": board_id, "user": member.model_dump()})
    return member


async def update_member_role(board_id: str, user_id: str, role_name: str) -> MemberResponse:
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")
    if board.owner_id == user_id:
        raise BadRequest("Cannot change the board owner's role")

    membership = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user_id}},
        include={"user": True},
    )
    if not membership or not membership.user:
        raise NotFound("Membership")

    role = await _get_or_create_role(role_name)
    await db.boardmember.update(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user_id}},
        data={"role": {"connect": {"id": role.id}}},
    )

    return MemberResponse(
        id=membership.user.id,
        name=membership.user.name,
        email=membership.user.email,
        avatar_url=membership.user.avatar_url,
        role=role.name,
    )


async def remove_member(board_id: str, user_id: str) -> None:
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")
    if board.owner_id == user_id:
        raise BadRequest("Cannot remove the board owner")

    membership = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user_id}}
    )
    if not membership:
        raise NotFound("Membership")

    await db.boardmember.delete(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user_id}}
    )
    await emit_to_board(board_id, "member:left", {"board_id": board_id, "user_id": user_id})


# ── Router ──

router = APIRouter(tags=["Members"])


@router.get("/boards/{board_id}/members", response_model=list[MemberResponse])
async def list_members_route(
    board_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> list[MemberResponse]:
    await require_board_member(board_id, user)
    return await list_members(board_id=board_id)


@router.post("/boards/{board_id}/members", response_model=MemberResponse, status_code=201)
async def invite_member_route(
    board_id: str, body: InviteRequest, user: dict[str, Any] = Depends(get_current_user)
) -> MemberResponse:
    await require_board_admin(board_id, user)
    return await invite_member(board_id=board_id, email=body.email, role_name=body.role)


@router.patch("/boards/{board_id}/members/{user_id}", response_model=MemberResponse)
async def update_member_role_route(
    board_id: str,
    user_id: str,
    body: MemberRoleUpdate,
    user: dict[str, Any] = Depends(get_current_user),
) -> MemberResponse:
    await require_board_admin(board_id, user)
    return await update_member_role(board_id=board_id, user_id=user_id, role_name=body.role)


@router.delete("/boards/{board_id}/members/{user_id}", status_code=204)
async def remove_member_route(
    board_id: str, user_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> None:
    await require_board_admin(board_id, user)
    await remove_member(board_id=board_id, user_id=user_id)
