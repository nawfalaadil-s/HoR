import { describe, it, expect, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RouteMetadata from "@/routes/RouteMetadata";

describe("RouteMetadata SEO", () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="description" content="" />
      <meta name="robots" content="" />
      <meta property="og:title" content="" />
      <meta property="og:description" content="" />
      <meta property="og:url" content="" />
      <meta name="twitter:title" content="" />
      <meta name="twitter:description" content="" />
      <meta name="twitter:url" content="" />
      <link rel="canonical" href="" />
    `;
  });

  it("marks public pages indexable with route-specific canonical URL", async () => {
    render(
      <MemoryRouter initialEntries={["/privacy-policy"]}>
        <RouteMetadata />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toContain("Privacy Policy");
    });
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("index, follow");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toContain("/privacy-policy");
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute("content")).toContain("Privacy Policy");
  });

  it("marks authenticated and admin routes noindex, nofollow", async () => {
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <RouteMetadata />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toContain("Admin Dashboard");
    });
    expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex, nofollow");
  });
});
