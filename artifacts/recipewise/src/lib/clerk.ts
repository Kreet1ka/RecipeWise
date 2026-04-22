import { shadcn } from "@clerk/themes";
import { ruRU } from "@clerk/localizations";

export const basePath = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

export const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string;
export const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL as string | undefined;

export const clerkLocalization = ruRU;

export const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl:
      typeof window !== "undefined"
        ? `${window.location.origin}${basePath}/logo.svg`
        : `${basePath}/logo.svg`,
    socialButtonsPlacement: "top" as const,
    socialButtonsVariant: "blockButton" as const,
  },
  variables: {
    colorPrimary: "hsl(24, 95%, 53%)",
    colorForeground: "hsl(20, 14%, 10%)",
    colorMutedForeground: "hsl(20, 10%, 40%)",
    colorDanger: "hsl(0, 84%, 60%)",
    colorBackground: "hsl(40, 33%, 99%)",
    colorInput: "hsl(40, 33%, 96%)",
    colorInputForeground: "hsl(20, 14%, 10%)",
    colorNeutral: "hsl(20, 14%, 20%)",
    colorModalBackdrop: "rgba(20, 14, 8, 0.55)",
    fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    borderRadius: "0.875rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox:
      "bg-white dark:bg-[hsl(20_14%_8%)] rounded-3xl w-[440px] max-w-full overflow-hidden border border-[hsl(40_15%_85%)] dark:border-[hsl(20_14%_15%)] shadow-2xl shadow-orange-500/10",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-2xl font-bold text-foreground",
    headerSubtitle: "text-sm text-muted-foreground",
    socialButtonsBlockButton:
      "!border !border-[hsl(40_15%_85%)] hover:!bg-[hsl(40_33%_96%)] !rounded-xl !h-11",
    socialButtonsBlockButtonText: "text-foreground font-medium",
    formFieldLabel: "text-sm font-medium text-foreground",
    formFieldInput:
      "!rounded-xl !h-11 !bg-[hsl(40_33%_96%)] !border !border-[hsl(40_15%_85%)] focus:!border-primary",
    formButtonPrimary:
      "!rounded-xl !h-11 !bg-primary hover:!bg-primary/90 !shadow-lg !shadow-primary/20 !font-medium",
    footerActionText: "text-sm text-muted-foreground",
    footerActionLink: "text-sm text-primary font-medium hover:underline",
    dividerLine: "bg-[hsl(40_15%_85%)]",
    dividerText: "text-xs text-muted-foreground",
    identityPreviewEditButton: "text-primary",
    formFieldSuccessText: "text-green-600 text-xs",
    alert: "rounded-xl",
    alertText: "text-sm",
    otpCodeFieldInput:
      "!rounded-xl !bg-[hsl(40_33%_96%)] !border !border-[hsl(40_15%_85%)]",
    formFieldRow: "space-y-1.5",
    main: "gap-4",
    logoBox: "justify-center mb-2",
    logoImage: "h-10 w-10",
    footerAction: "py-3",
  },
};
