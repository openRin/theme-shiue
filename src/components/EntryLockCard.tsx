import { Icon, type ThemeSiteViewModel } from "@openrin/theme-sdk";
import { Eye, EyeOff, Lock } from "lucide";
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
        <Icon icon={Lock} size={20} />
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
        <div class="shiue-entry-lock-field">
          <input
            type="password"
            class="shiue-entry-lock-input"
            data-rin-unlock-input=""
            autocomplete="current-password"
            placeholder={labels.passwordPlaceholder}
            aria-label={labels.passwordPlaceholder}
            required
          />
          <button
            type="button"
            class="shiue-entry-lock-toggle"
            data-rin-unlock-toggle=""
            data-show-label={labels.showPassword}
            data-hide-label={labels.hidePassword}
            aria-label={labels.showPassword}
            aria-pressed="false"
          >
            <span class="shiue-entry-lock-eye-show" aria-hidden="true">
              <Icon icon={Eye} size={17} />
            </span>
            <span class="shiue-entry-lock-eye-hide" aria-hidden="true">
              <Icon icon={EyeOff} size={17} />
            </span>
          </button>
        </div>
        <button type="submit" class="shiue-entry-lock-btn">
          {labels.unlockButton}
        </button>
      </form>
      <p class="shiue-entry-lock-error" data-rin-unlock-error="" role="alert" hidden />
    </div>
  );
}
