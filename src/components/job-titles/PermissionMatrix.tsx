import { Checkbox } from "@/components/ui/checkbox";
import { PERMISSION_GROUPS, type Permission } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";

type Resource =
  | "employees"
  | "requests"
  | "job_titles"
  | "invite_code"
  | "attendance"
  | "shifts"
  | "leave"
  | "payroll"
  | "reports";

/** Checkbox grid of company permissions, grouped by the data they protect. */
export function PermissionMatrix({
  value,
  onChange,
  disabled,
  idPrefix,
}: {
  value: readonly Permission[];
  onChange: (next: Permission[]) => void;
  disabled?: boolean;
  idPrefix: string;
}) {
  const { t } = usePreferences();
  const toggle = (p: Permission, on: boolean) => {
    const set = new Set(value);
    if (on) set.add(p);
    else set.delete(p);
    onChange([...set]);
  };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PERMISSION_GROUPS.map((group) => (
        <fieldset key={group.resource} className="rounded-lg border p-3" disabled={disabled}>
          <legend className="px-1 text-sm font-medium">
            {t.permissions.resources[group.resource as Resource]}
          </legend>
          <div className="mt-1 space-y-2">
            {group.permissions.map((p) => {
              const id = `${idPrefix}-${p}`;
              return (
                <label
                  key={p}
                  htmlFor={id}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <Checkbox
                    id={id}
                    checked={value.includes(p)}
                    disabled={disabled}
                    onCheckedChange={(v) => toggle(p, v === true)}
                  />
                  {t.permissions.actions[p]}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function PermissionChips({ permissions }: { permissions: readonly Permission[] }) {
  const { t, lang } = usePreferences();
  if (permissions.length === 0) {
    return <p className="text-xs text-muted-foreground">{t.jobTitles.noPermissions}</p>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {PERMISSION_GROUPS.flatMap((group) => {
        const held = group.permissions.filter((p) => permissions.includes(p));
        if (held.length === 0) return [];
        return [
          <span
            key={group.resource}
            className="rounded-md border bg-muted/50 px-2 py-0.5 text-xs text-muted-foreground"
          >
            <span className="font-medium text-foreground">
              {t.permissions.resources[group.resource as Resource]}
            </span>
            {": "}
            {held.map((p) => t.permissions.actions[p]).join(lang === "ar" ? "، " : ", ")}
          </span>,
        ];
      })}
    </div>
  );
}
