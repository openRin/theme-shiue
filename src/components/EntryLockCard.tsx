import { Icon, type ThemeSiteViewModel } from "@openrin/theme-sdk";
import { Lock } from "lucide";
import type { ShiueLabels } from "../labels.ts";

interface Props {
  slug: string;
  passwordHint?: string | null;
  site: ThemeSiteViewModel;
  labels: ShiueLabels;
}

export function EntryLockCard({ slug, passwordHint, site, labels }: Props) {
  return (
    <div
      class="shiue-entry-lock"
      data-rin-island="entry-unlock"
      data-hydrate="load"
      data-slug={slug}
      data-locale={site.locale}
    >
      <div class="shiue-entry-lock-icon" aria-hidden="true">
        <Icon icon={Lock} size={22} />
      </div>
      <h2 class="shiue-entry-lock-title">{labels.protectedTitle}</h2>
      <p class="shiue-entry-lock-desc">{labels.protectedDesc}</p>
      {passwordHint ? (
        <p class="shiue-entry-lock-hint">
          <span class="shiue-entry-lock-hint-label">{labels.passwordHintLabel}</span>
          <span>{passwordHint}</span>
        </p>
      ) : null}
      <form class="rin-entry-unlock-form shiue-entry-lock-form" data-rin-unlock-form="">
        <input
          type="password"
          class="shiue-entry-lock-input"
          autocomplete="current-password"
          placeholder={labels.passwordPlaceholder}
          aria-label={labels.passwordPlaceholder}
          required
        />
        <button type="submit" class="shiue-pill-button shiue-entry-lock-btn">
          {labels.unlockButton}
        </button>
      </form>
      <p class="shiue-entry-lock-error" data-rin-unlock-error="" role="alert" hidden />
    </div>
  );
}
