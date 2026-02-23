import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/reply/reply-layout-skeleton", () => ({
  ReplyLayoutSkeleton: () => <div data-testid="reply-layout-skeleton">Loading...</div>,
}));

import ReplyMailboxFolderLoading from "./loading";

describe("ReplyMailboxFolderLoading", () => {
  it("should render the ReplyLayoutSkeleton", () => {
    render(<ReplyMailboxFolderLoading />);

    expect(screen.getByTestId("reply-layout-skeleton")).toBeInTheDocument();
  });
});
