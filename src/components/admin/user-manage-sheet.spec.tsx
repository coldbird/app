import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { UserManageSheet } from "./user-manage-sheet";

jest.mock("@/actions/admin.actions", () => ({
  fetchAllLabelsAction: jest.fn(),
  fetchUserLabelsAction: jest.fn(),
  createLabelAction: jest.fn(),
  assignLabelAction: jest.fn(),
  removeLabelAction: jest.fn(),
  fetchUserNotesAction: jest.fn(),
  addAdminNoteAction: jest.fn(),
  deleteAdminNoteAction: jest.fn(),
}));

import {
  fetchAllLabelsAction,
  fetchUserLabelsAction,
  createLabelAction,
  assignLabelAction,
  removeLabelAction,
  fetchUserNotesAction,
  addAdminNoteAction,
  deleteAdminNoteAction,
} from "@/actions/admin.actions";

const mockFetchAll = fetchAllLabelsAction as jest.MockedFunction<typeof fetchAllLabelsAction>;
const mockFetchUser = fetchUserLabelsAction as jest.MockedFunction<typeof fetchUserLabelsAction>;
const mockCreate = createLabelAction as jest.MockedFunction<typeof createLabelAction>;
const mockAssign = assignLabelAction as jest.MockedFunction<typeof assignLabelAction>;
const mockRemoveLabel = removeLabelAction as jest.MockedFunction<typeof removeLabelAction>;
const mockFetchNotes = fetchUserNotesAction as jest.MockedFunction<typeof fetchUserNotesAction>;
const mockAddNote = addAdminNoteAction as jest.MockedFunction<typeof addAdminNoteAction>;
const mockDeleteNote = deleteAdminNoteAction as jest.MockedFunction<typeof deleteAdminNoteAction>;

const defaultProps = {
  userId: "user_1",
  userName: "Alice",
  userEmail: "alice@x.com",
  open: true,
  onOpenChange: jest.fn(),
};

const allLabels = [
  { id: "lbl_1", name: "Hot", color: "#ef4444" },
  { id: "lbl_2", name: "VIP", color: "#6366f1" },
];

const existingNote = {
  id: "note_1",
  content: "First note",
  createdAt: "2026-01-01T10:00:00.000Z",
};

function setup(overrides = {}) {
  mockFetchAll.mockResolvedValue({ success: true, data: allLabels });
  mockFetchUser.mockResolvedValue({ success: true, data: [] });
  mockFetchNotes.mockResolvedValue({ success: true, data: [] });
  return render(<UserManageSheet {...defaultProps} {...overrides} />);
}

describe("UserManageSheet", () => {
  beforeEach(() => jest.clearAllMocks());

  it("renders user name and email in the header", async () => {
    setup();
    await waitFor(() => expect(screen.getByText("Alice")).toBeInTheDocument());
    expect(screen.getByText("alice@x.com")).toBeInTheDocument();
  });

  it("shows 'No labels assigned' when user has no labels", async () => {
    setup();
    await waitFor(() =>
      expect(screen.getByText(/no labels assigned/i)).toBeInTheDocument(),
    );
  });

  it("shows assigned label badges", async () => {
    mockFetchAll.mockResolvedValue({ success: true, data: allLabels });
    mockFetchUser.mockResolvedValue({ success: true, data: [allLabels[0]] });
    mockFetchNotes.mockResolvedValue({ success: true, data: [] });

    render(<UserManageSheet {...defaultProps} />);

    await waitFor(() =>
      expect(screen.getByLabelText("Assigned labels")).toBeInTheDocument(),
    );
    expect(within(screen.getByLabelText("Assigned labels")).getByText("Hot")).toBeInTheDocument();
  });

  it("removes a label when clicking the x button on a badge", async () => {
    mockFetchAll.mockResolvedValue({ success: true, data: allLabels });
    mockFetchUser.mockResolvedValue({ success: true, data: [allLabels[0]] });
    mockFetchNotes.mockResolvedValue({ success: true, data: [] });
    mockRemoveLabel.mockResolvedValue({ success: true });

    render(<UserManageSheet {...defaultProps} />);

    await waitFor(() =>
      expect(screen.getByLabelText("Assigned labels")).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByRole("button", { name: /remove label hot/i }));

    await waitFor(() =>
      expect(mockRemoveLabel).toHaveBeenCalledWith("user_1", "lbl_1"),
    );
  });

  it("shows 'No notes yet' when user has no notes", async () => {
    setup();
    await waitFor(() =>
      expect(screen.getByText(/no notes yet/i)).toBeInTheDocument(),
    );
  });

  it("renders existing notes", async () => {
    mockFetchAll.mockResolvedValue({ success: true, data: [] });
    mockFetchUser.mockResolvedValue({ success: true, data: [] });
    mockFetchNotes.mockResolvedValue({ success: true, data: [existingNote] });

    render(<UserManageSheet {...defaultProps} />);

    await waitFor(() => expect(screen.getByText("First note")).toBeInTheDocument());
  });

  it("adds a new note on button click", async () => {
    mockFetchAll.mockResolvedValue({ success: true, data: [] });
    mockFetchUser.mockResolvedValue({ success: true, data: [] });
    mockFetchNotes.mockResolvedValue({ success: true, data: [] });
    mockAddNote.mockResolvedValue({
      success: true,
      data: { id: "n_new", content: "Hello world", createdAt: new Date().toISOString() },
    });

    render(<UserManageSheet {...defaultProps} />);

    await waitFor(() => screen.getByRole("textbox", { name: /new note/i }));

    fireEvent.change(screen.getByRole("textbox", { name: /new note/i }), {
      target: { value: "Hello world" },
    });
    fireEvent.click(screen.getByRole("button", { name: /add note/i }));

    await waitFor(() =>
      expect(mockAddNote).toHaveBeenCalledWith("user_1", "Hello world"),
    );
    await waitFor(() => expect(screen.getByText("Hello world")).toBeInTheDocument());
  });

  it("deletes a note when clicking delete button", async () => {
    mockFetchAll.mockResolvedValue({ success: true, data: [] });
    mockFetchUser.mockResolvedValue({ success: true, data: [] });
    mockFetchNotes.mockResolvedValue({ success: true, data: [existingNote] });
    mockDeleteNote.mockResolvedValue({ success: true });

    render(<UserManageSheet {...defaultProps} />);

    await waitFor(() => screen.getByText("First note"));

    fireEvent.click(screen.getByRole("button", { name: /delete note/i }));

    await waitFor(() =>
      expect(mockDeleteNote).toHaveBeenCalledWith("note_1"),
    );
    await waitFor(() =>
      expect(screen.queryByText("First note")).not.toBeInTheDocument(),
    );
  });

  it("does not load data when sheet is closed", () => {
    render(<UserManageSheet {...defaultProps} open={false} />);
    expect(mockFetchAll).not.toHaveBeenCalled();
  });

  it("disables add note button when input is empty", async () => {
    setup();
    await waitFor(() => screen.getByRole("button", { name: /add note/i }));
    expect(screen.getByRole("button", { name: /add note/i })).toBeDisabled();
  });
});
