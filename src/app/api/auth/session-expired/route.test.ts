import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/auth/session-expired", () => {
  it("efface le cookie puis renvoie vers login avec un retour local sûr", async () => {
    const request = new NextRequest(
      "https://blog.example.test/api/auth/session-expired?next=%2Ftopics%2Fnew%3Fdraft%3D1",
    );

    const response = await GET(request);

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/topics/new?draft=1");
    expect(response.headers.get("set-cookie")).toContain("estm_member_session=");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("remplace un retour externe par la racine locale", async () => {
    const request = new NextRequest(
      "https://blog.example.test/api/auth/session-expired?next=https%3A%2F%2Foutside.example",
    );

    const response = await GET(request);
    const location = new URL(response.headers.get("location") ?? "");

    expect(location.origin).toBe("https://blog.example.test");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/");
    expect(response.headers.get("location")).not.toContain("outside.example");
  });

  it("réduit un retour vers login à la racine pour ne pas reboucler", async () => {
    const request = new NextRequest(
      "https://blog.example.test/api/auth/session-expired?next=%2Flogin%3Fnext%3D%252Faccount",
    );

    const response = await GET(request);
    const location = new URL(response.headers.get("location") ?? "");

    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/");
  });
});
