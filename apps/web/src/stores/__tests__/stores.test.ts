import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearToken, extractErrorMessage, getRefreshToken, getToken, setTokens } from "../../services/api";
import { authApi, boardsApi, tasksApi } from "../../services/endpoints";
import { useAuthStore } from "../authStore";
import { useBoardDetailStore } from "../boardDetailStore";
import { useBoardStore } from "../boardStore";

describe("api error extraction & token storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("extracts nested FastAPI AppException messages", () => {
    const err = new AxiosError(
      "Request failed",
      "403",
      undefined,
      undefined,
      {
        status: 403,
        statusText: "Forbidden",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { error: { code: "FORBIDDEN", message: "Admin access required" } },
      },
    );
    expect(extractErrorMessage(err)).toBe("Admin access required");
  });

  it("extracts Pydantic 422 validation messages", () => {
    const err = new AxiosError(
      "Unprocessable",
      "422",
      undefined,
      undefined,
      {
        status: 422,
        statusText: "Unprocessable Entity",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { detail: [{ msg: "String should have at least 8 characters" }] },
      },
    );
    expect(extractErrorMessage(err)).toBe("String should have at least 8 characters");
  });

  it("stores and clears both access and refresh tokens", () => {
    setTokens("acc-1", "ref-1");
    expect(getToken()).toBe("acc-1");
    expect(getRefreshToken()).toBe("ref-1");
    clearToken();
    expect(getToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });
});

describe("Zustand stores API integration", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ user: null, loading: false });
    useBoardStore.getState().reset();
    useBoardDetailStore.getState().clear();
    vi.restoreAllMocks();
  });

  it("authStore.init clears state when no tokens are stored", async () => {
    await useAuthStore.getState().init();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().loading).toBe(false);
  });

  it("authStore.login stores tokens, sets user, and logout clears stores", async () => {
    vi.spyOn(authApi, "login").mockResolvedValue({
      user: { id: "u-1", name: "Alex", email: "alex@example.com", avatar_url: null },
      tokens: { access_token: "a1", refresh_token: "r1", token_type: "bearer" },
    });
    vi.spyOn(authApi, "logout").mockResolvedValue();

    const user = await useAuthStore
      .getState()
      .login({ email: "alex@example.com", password: "Password@123" });
    expect(user.email).toBe("alex@example.com");
    expect(getToken()).toBe("a1");
    expect(getRefreshToken()).toBe("r1");

    useBoardStore.setState({
      boards: [
        {
          id: "b-1",
          title: "Roadmap",
          description: null,
          color: "#2f8159",
          owner_id: "u-1",
          is_owner: true,
          task_count: 0,
          member_count: 1,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
      ],
      loading: false,
    });

    await useAuthStore.getState().logout();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useBoardStore.getState().boards).toEqual([]);
    expect(getToken()).toBeNull();
  });

  it("boardDetailStore.moveTask rolls back optimistic move on API failure", async () => {
    const initialTask = {
      id: "t-1",
      board_id: "b-1",
      column_id: "c-1",
      title: "Ship API",
      description: null,
      priority: "high" as const,
      due_date: null,
      assignee_id: null,
      assignee_name: null,
      assignee_email: null,
      assignee_avatar: null,
      labels: [],
      position: 0,
      source: "manual" as const,
      created_by: "u-1",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };

    useBoardDetailStore.setState({
      loading: false,
      activities: [],
      detail: {
        board: {
          id: "b-1",
          title: "Board",
          description: null,
          color: "#2f8159",
          owner_id: "u-1",
          is_owner: true,
          task_count: 1,
          member_count: 1,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
        columns: [
          { id: "c-1", board_id: "b-1", title: "Todo", position: 0 },
          { id: "c-2", board_id: "b-1", title: "Done", position: 1 },
        ],
        tasks: [initialTask],
        members: [],
        labels: [],
        role: "owner",
      },
    });

    vi.spyOn(tasksApi, "move").mockRejectedValue(new Error("Forbidden"));

    await expect(useBoardDetailStore.getState().moveTask("t-1", "c-2", 5)).rejects.toThrow(
      "Forbidden",
    );
    expect(useBoardDetailStore.getState().detail?.tasks[0]?.column_id).toBe("c-1");
  });

  it("boardStore.fetchBoards loads boards from boardsApi", async () => {
    vi.spyOn(boardsApi, "list").mockResolvedValue([
      {
        id: "b-9",
        title: "Sprint 1",
        description: null,
        color: "#2f8159",
        owner_id: "u-1",
        is_owner: true,
        task_count: 3,
        member_count: 2,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
    ]);

    await useBoardStore.getState().fetchBoards();
    expect(useBoardStore.getState().boards).toHaveLength(1);
    expect(useBoardStore.getState().boards[0]?.title).toBe("Sprint 1");
  });
});
