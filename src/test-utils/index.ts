/**
 * Test utilities barrel export.
 *
 * Import in test files via: import { buildMailbox, mockSession } from "@/test-utils";
 */

/* ── Data Factories ───────────────────────────────────────────────────────── */

export {
  buildCustomer,
  buildDomain,
  buildMailbox,
  buildSequencer,
  buildWarmupStrategy,
  buildVirtualProfile,
  buildBooking,
  buildHealthSettings,
  buildSuccessResult,
  buildErrorResult,
  resetFactoryCounter,
} from "./factories";

/* ── Action Test Helpers ──────────────────────────────────────────────────── */

export {
  mockSession,
  mockNoSession,
  expectActionSuccess,
  expectActionError,
  expectFieldErrors,
} from "./action-helpers";

/* ── Navigation Mock Helpers ──────────────────────────────────────────────── */

export {
  mockRouter,
  mockPathname,
  mockSearchParams,
  mockRedirect,
  resetNavigationMocks,
} from "./mock-navigation";

/* ── UI Component Mocks ──────────────────────────────────────────────────── */

export {
  alertDialogMock,
  avatarMock,
  badgeMock,
  buttonMock,
  calendarMock,
  cardMock,
  checkboxMock,
  collapsibleMock,
  commandMock,
  dialogMock,
  drawerMock,
  dropdownMenuMock,
  inputMock,
  labelMock,
  popoverMock,
  progressMock,
  selectMock,
  separatorMock,
  sheetMock,
  skeletonMock,
  sliderMock,
  switchMock,
  tableMock,
  tabsMock,
  textareaMock,
  tooltipMock,
} from "./mock-ui-components";
