import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/reply/reply-layout-skeleton", () => ({
  ReplyLayoutSkeleton: () => <div data-testid="reply-layout-skeleton">Loading...</div>,
}));

import ReplyLoading from "./loading";

describe("ReplyLoading", () => {
  it("should render the ReplyLayoutSkeleton", () => {
    render(<ReplyLoading />);

    expect(screen.getByTestId("reply-layout-skeleton")).toBeInTheDocument();
  });
});
