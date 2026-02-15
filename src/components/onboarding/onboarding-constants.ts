import type { ComponentType } from "react";
import type { IconProps } from "@tabler/icons-react";
import {
  IconBrandWhatsapp,
  IconBellOff,
  IconBuildingSkyscraper,
  IconUser,
  IconArrowsExchange,
  IconBuildingEstate,
  IconHomeHand,
  IconUserCode,
  IconBriefcase,
  IconMailOff,
  IconMessageOff,
  IconSettingsExclamation,
  IconMailCog,
  IconFlame,
  IconChartBar,
  IconCoin,
  IconClockExclamation,
  IconShieldExclamation,
  IconMail,
  IconMailPlus,
  IconMailbox,
  IconServer,
  IconServerCog,
  IconCloud,
  IconBolt,
  IconBrain,
  IconSend,
  IconFeather,
  IconRocket,
  IconMailFast,
  IconTargetArrow,
  IconMailForward,
  IconCircleOff,
  IconShoppingCart,
  IconBuilding,
  IconHeartbeat,
  IconCash,
  IconSchool,
  IconSpeakerphone,
  IconUsersGroup,
  IconScale,
  IconBuildingFactory,
  IconPlane,
  IconCar,
  IconSalad,
  IconShieldCheck,
  IconUsers,
  IconSeedling,
  IconPlant,
  IconPlant2,
  IconTree,
  IconTrees,
  IconMountain,
  IconTrendingDown,
  IconMinus,
  IconEqual,
  IconTrendingUp,
  IconArrowUp,
  IconArrowBigUp,
  IconNews,
  IconDeviceTv,
  IconBrandInstagram,
  IconBrandFacebook,
  IconBrandLinkedin,
  IconBrandX,
  IconBrandYoutube,
  IconBrandGoogle,
  IconMessageCircle,
  IconPresentation,
  IconBrandReddit,
  IconCoinMonero,
  IconCashBanknote,
  IconDiamond,
  IconTrophy,
  IconMessageCheck,
  IconTestPipe,
  IconArrowsMaximize,
  IconReplace,
  IconCoinOff,
  IconRobot,
  IconChartLine,
  IconDots,
  IconDeviceDesktop,
} from "@tabler/icons-react";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface OnboardingOption {
  readonly id: string;
  readonly label: string;
  readonly icon: ComponentType<IconProps>;
}

export interface StepConfig {
  readonly title: string;
  readonly subtitle: string;
}

// ─── Step Configuration ─────────────────────────────────────────────────────

export const ONBOARDING_STEPS = [
  "PHONE_VERIFICATION",
  "WHATSAPP_CONSENT",
  "MARKETING_FOCUS",
  "BUSINESS_TYPE",
  "BIGGEST_PAIN_POINT",
  "MAILBOX_COUNT",
  "CURRENT_TOOLS",
  "TARGET_SECTOR",
  "TEAM_SIZE",
  "EXPERIENCE_DURATION",
  "EXPECTED_REPLY_RATE",
  "REFERRAL_SOURCE",
  "MONTHLY_BUDGET",
  "GOALS",
] as const;

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number];

export const STEP_CONFIGS: Record<OnboardingStepId, StepConfig> = {
  PHONE_VERIFICATION: {
    title: "What's your phone number?",
    subtitle: "We'll send you a verification code via SMS.",
  },
  WHATSAPP_CONSENT: {
    title: "Can we send you notifications on WhatsApp?",
    subtitle: "Stay updated with important alerts and tips.",
  },
  MARKETING_FOCUS: {
    title: "What is your primary focus for cold email marketing?",
    subtitle: "This helps us tailor your experience.",
  },
  BUSINESS_TYPE: {
    title: "Are you a cold email marketing agency or doing it in-house?",
    subtitle: "We'll customize features based on your setup.",
  },
  BIGGEST_PAIN_POINT: {
    title: "What's your biggest challenge with cold email right now?",
    subtitle: "We'll prioritize solving this for you.",
  },
  MAILBOX_COUNT: {
    title: "How many mailboxes do you manage?",
    subtitle: "This helps us recommend the right plan.",
  },
  CURRENT_TOOLS: {
    title: "What tools do you currently use for cold email?",
    subtitle: "Select all that apply.",
  },
  TARGET_SECTOR: {
    title: "What sectors do you send cold email marketing in?",
    subtitle: "Select all that apply.",
  },
  TEAM_SIZE: {
    title: "How many people are on your team?",
    subtitle: "This helps us understand your scale.",
  },
  EXPERIENCE_DURATION: {
    title: "How long have you been doing cold email marketing?",
    subtitle: "From beginner to expert — we've got you covered.",
  },
  EXPECTED_REPLY_RATE: {
    title: "What is your expected reply rate?",
    subtitle: "Select the ranges you typically aim for.",
  },
  REFERRAL_SOURCE: {
    title: "Where did you hear about us?",
    subtitle: "Help us understand how you found coldBirds.",
  },
  MONTHLY_BUDGET: {
    title: "What's your approximate monthly budget for cold email infrastructure?",
    subtitle: "This helps us recommend the right plan.",
  },
  GOALS: {
    title: "What are you trying to achieve with coldBirds?",
    subtitle: "Select all that apply. You can also add notes.",
  },
} as const;

// ─── WhatsApp Options ───────────────────────────────────────────────────────

export const WHATSAPP_OPTIONS: readonly OnboardingOption[] = [
  { id: "yes", label: "Yes, notify me on WhatsApp", icon: IconBrandWhatsapp },
  { id: "no", label: "No thanks", icon: IconBellOff },
] as const;

// ─── Marketing Focus Options ────────────────────────────────────────────────

export const MARKETING_FOCUS_OPTIONS: readonly OnboardingOption[] = [
  { id: "B2B", label: "B2B (Business to Business)", icon: IconBuildingSkyscraper },
  { id: "B2C", label: "B2C (Business to Consumer)", icon: IconUser },
  { id: "BOTH", label: "Both B2B & B2C", icon: IconArrowsExchange },
] as const;

// ─── Business Type Options ──────────────────────────────────────────────────

export const BUSINESS_TYPE_OPTIONS: readonly OnboardingOption[] = [
  { id: "AGENCY", label: "Agency", icon: IconBuildingEstate },
  { id: "INHOUSE", label: "In-house", icon: IconHomeHand },
  { id: "FREELANCER", label: "Freelancer / Consultant", icon: IconUserCode },
  { id: "RESELLER", label: "Reseller / White-label", icon: IconBriefcase },
] as const;

// ─── Biggest Pain Point Options ─────────────────────────────────────────────

export const PAIN_POINT_OPTIONS: readonly OnboardingOption[] = [
  { id: "spam", label: "Emails landing in spam", icon: IconMailOff },
  { id: "low_replies", label: "Low reply rates", icon: IconMessageOff },
  { id: "complex_setup", label: "Domain/mailbox setup is complex", icon: IconSettingsExclamation },
  { id: "too_many_accounts", label: "Managing too many accounts", icon: IconMailCog },
  { id: "slow_warmup", label: "Warmup takes too long", icon: IconFlame },
  { id: "poor_analytics", label: "Tracking & analytics are lacking", icon: IconChartBar },
  { id: "expensive", label: "Too expensive with current tools", icon: IconCoin },
  { id: "manual_effort", label: "Takes too much manual effort", icon: IconClockExclamation },
  { id: "deliverability", label: "Deliverability issues", icon: IconShieldExclamation },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Mailbox Count Options ──────────────────────────────────────────────────

export const MAILBOX_COUNT_OPTIONS: readonly OnboardingOption[] = [
  { id: "UNDER_10", label: "Less than 10", icon: IconMail },
  { id: "FROM_10_TO_50", label: "10–50", icon: IconMailPlus },
  { id: "FROM_50_TO_100", label: "50–100", icon: IconMailbox },
  { id: "FROM_100_TO_500", label: "100–500", icon: IconServer },
  { id: "FROM_500_TO_1K", label: "500–1,000", icon: IconServerCog },
  { id: "OVER_1K", label: "1,000+", icon: IconCloud },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Current Tools Options ──────────────────────────────────────────────────

export const CURRENT_TOOLS_OPTIONS: readonly OnboardingOption[] = [
  { id: "instantly", label: "Instantly", icon: IconBolt },
  { id: "smartlead", label: "Smartlead", icon: IconBrain },
  { id: "lemlist", label: "Lemlist", icon: IconSend },
  { id: "woodpecker", label: "Woodpecker", icon: IconFeather },
  { id: "apollo", label: "Apollo", icon: IconRocket },
  { id: "mailshake", label: "Mailshake", icon: IconMailFast },
  { id: "saleshandy", label: "Saleshandy", icon: IconMail },
  { id: "snov", label: "Snov.io", icon: IconTargetArrow },
  { id: "reply_io", label: "Reply.io", icon: IconMailForward },
  { id: "gmass", label: "GMass", icon: IconMailPlus },
  { id: "none", label: "None yet", icon: IconCircleOff },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Target Sector Options ──────────────────────────────────────────────────

export const TARGET_SECTOR_OPTIONS: readonly OnboardingOption[] = [
  { id: "saas", label: "SaaS", icon: IconCloud },
  { id: "it_services", label: "IT Services", icon: IconDeviceDesktop },
  { id: "ecommerce", label: "E-commerce", icon: IconShoppingCart },
  { id: "real_estate", label: "Real Estate", icon: IconBuilding },
  { id: "healthcare", label: "Healthcare", icon: IconHeartbeat },
  { id: "finance", label: "Finance & Banking", icon: IconCash },
  { id: "education", label: "Education", icon: IconSchool },
  { id: "marketing", label: "Marketing & Advertising", icon: IconSpeakerphone },
  { id: "recruiting", label: "Recruiting & Staffing", icon: IconUsersGroup },
  { id: "legal", label: "Legal", icon: IconScale },
  { id: "manufacturing", label: "Manufacturing", icon: IconBuildingFactory },
  { id: "travel", label: "Travel & Hospitality", icon: IconPlane },
  { id: "automotive", label: "Automotive", icon: IconCar },
  { id: "food", label: "Food & Beverage", icon: IconSalad },
  { id: "insurance", label: "Insurance", icon: IconShieldCheck },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Team Size Options ──────────────────────────────────────────────────────

export const TEAM_SIZE_OPTIONS: readonly OnboardingOption[] = [
  { id: "SOLO", label: "Just me", icon: IconUser },
  { id: "FROM_2_TO_5", label: "2–5", icon: IconUsers },
  { id: "FROM_6_TO_15", label: "6–15", icon: IconUsersGroup },
  { id: "FROM_16_TO_50", label: "16–50", icon: IconBuilding },
  { id: "OVER_50", label: "50+", icon: IconBuildingSkyscraper },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Experience Duration Options ────────────────────────────────────────────

export const EXPERIENCE_OPTIONS: readonly OnboardingOption[] = [
  { id: "LESS_THAN_3_MONTHS", label: "Less than 3 months", icon: IconSeedling },
  { id: "THREE_TO_6_MONTHS", label: "3–6 months", icon: IconPlant },
  { id: "SIX_TO_12_MONTHS", label: "6–12 months", icon: IconPlant2 },
  { id: "ONE_TO_2_YEARS", label: "1–2 years", icon: IconTree },
  { id: "TWO_TO_5_YEARS", label: "2–5 years", icon: IconTrees },
  { id: "OVER_5_YEARS", label: "5+ years", icon: IconMountain },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Expected Reply Rate Options ────────────────────────────────────────────

export const REPLY_RATE_OPTIONS: readonly OnboardingOption[] = [
  { id: "0.1_to_1", label: "0.1–1%", icon: IconTrendingDown },
  { id: "1_to_5", label: "1–5%", icon: IconMinus },
  { id: "5_to_10", label: "5–10%", icon: IconEqual },
  { id: "10_to_15", label: "10–15%", icon: IconTrendingUp },
  { id: "15_to_20", label: "15–20%", icon: IconArrowUp },
  { id: "20_to_30", label: "20–30%", icon: IconArrowBigUp },
  { id: "30_plus", label: "30%+", icon: IconRocket },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Referral Source Options ────────────────────────────────────────────────

export const REFERRAL_OPTIONS: readonly OnboardingOption[] = [
  { id: "newspaper", label: "Newspaper / Blog", icon: IconNews },
  { id: "television", label: "Television Ads", icon: IconDeviceTv },
  { id: "instagram", label: "Instagram", icon: IconBrandInstagram },
  { id: "facebook", label: "Facebook", icon: IconBrandFacebook },
  { id: "linkedin", label: "LinkedIn", icon: IconBrandLinkedin },
  { id: "twitter", label: "X (Twitter)", icon: IconBrandX },
  { id: "youtube", label: "YouTube", icon: IconBrandYoutube },
  { id: "google", label: "Google Search", icon: IconBrandGoogle },
  { id: "word_of_mouth", label: "Word of mouth", icon: IconMessageCircle },
  { id: "referral", label: "Referred by a friend", icon: IconUsers },
  { id: "webinar", label: "Webinar / Event", icon: IconPresentation },
  { id: "cold_email", label: "Cold email (yes, really!)", icon: IconMail },
  { id: "reddit", label: "Reddit", icon: IconBrandReddit },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Monthly Budget Options ────────────────────────────────────────────────

export const BUDGET_OPTIONS: readonly OnboardingOption[] = [
  { id: "UNDER_50", label: "Under $50", icon: IconCoin },
  { id: "FROM_50_TO_200", label: "$50–$200", icon: IconCoinMonero },
  { id: "FROM_200_TO_500", label: "$200–$500", icon: IconCash },
  { id: "FROM_500_TO_2K", label: "$500–$2,000", icon: IconCashBanknote },
  { id: "FROM_2K_TO_5K", label: "$2,000–$5,000", icon: IconDiamond },
  { id: "OVER_5K", label: "$5,000+", icon: IconTrophy },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Goals Options ──────────────────────────────────────────────────────────

export const GOAL_OPTIONS: readonly OnboardingOption[] = [
  { id: "increase_reply_rate", label: "Increase my reply rate", icon: IconMessageCheck },
  { id: "test_product", label: "Test the product", icon: IconTestPipe },
  { id: "scale_outreach", label: "Scale email outreach", icon: IconArrowsMaximize },
  { id: "improve_deliverability", label: "Improve deliverability", icon: IconShieldCheck },
  { id: "manage_clients", label: "Manage multiple clients", icon: IconUsersGroup },
  { id: "warmup_domains", label: "Warm up new domains", icon: IconFlame },
  { id: "migrate_tool", label: "Migrate from another tool", icon: IconReplace },
  { id: "reduce_costs", label: "Reduce costs", icon: IconCoinOff },
  { id: "automate", label: "Automate manual processes", icon: IconRobot },
  { id: "better_analytics", label: "Better analytics & reporting", icon: IconChartLine },
  { id: "other", label: "Other", icon: IconDots },
] as const;

// ─── Other Input Placeholders ───────────────────────────────────────────────

export const OTHER_PLACEHOLDERS: Record<string, string> = {
  BIGGEST_PAIN_POINT: "What's your biggest challenge?",
  MAILBOX_COUNT: "Enter your mailbox count",
  CURRENT_TOOLS: "Enter the tool you use",
  TARGET_SECTOR: "Enter your sector",
  TEAM_SIZE: "Enter your team size",
  EXPERIENCE_DURATION: "How long have you been doing this?",
  EXPECTED_REPLY_RATE: "Enter your expected rate (e.g. 35%)",
  REFERRAL_SOURCE: "Where did you hear about us?",
  MONTHLY_BUDGET: "Enter your budget",
  GOALS: "What are you trying to achieve?",
} as const;
