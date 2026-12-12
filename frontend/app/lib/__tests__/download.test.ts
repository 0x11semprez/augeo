import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadBlob } from "../download";

describe("downloadBlob", () => {
  let clickSpy: ReturnType<typeof vi.fn>;
  let removeSpy: ReturnType<typeof vi.fn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let appendChildSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    clickSpy = vi.fn();
    removeSpy = vi.fn();
    vi.spyOn(document, "createElement").mockReturnValue({
      set href(v: string) {
        this._href = v;
      },
      get href() {
        return this._href ?? "";
      },
      _href: "",
      download: "",
      rel: "",
      click: clickSpy,
      remove: removeSpy,
    } as unknown as HTMLAnchorElement);
    appendChildSpy = vi
      .spyOn(document.body, "appendChild")
      .mockImplementation((node) => node);
    createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:test");
    revokeObjectURLSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates an anchor, clicks it, and removes it", () => {
    const blob = new Blob(["test"], { type: "application/pdf" });
    downloadBlob(blob, "test.pdf", "application/pdf");

    expect(createObjectURLSpy).toHaveBeenCalled();
    expect(appendChildSpy).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();
  });

  it("revokes the object URL after a timeout", () => {
    vi.useFakeTimers();
    const blob = new Blob(["test"]);
    downloadBlob(blob, "test.pdf", "application/pdf");

    expect(revokeObjectURLSpy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(60_000);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith("blob:test");
    vi.useRealTimers();
  });
});
