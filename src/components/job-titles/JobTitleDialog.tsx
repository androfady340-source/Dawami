import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PermissionMatrix } from "@/components/job-titles/PermissionMatrix";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CompanyAccess } from "@/hooks/use-company-access";
import { errorMessage } from "@/lib/app-errors";
import {
  createJobTitle,
  setJobTitlePermissions,
  updateJobTitle,
  type JobTitle,
} from "@/lib/job-titles.functions";
import type { Permission } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";

const samePermissions = (a: readonly Permission[], b: readonly Permission[]) =>
  a.length === b.length && a.every((p) => b.includes(p));

/** Create or edit a job title. Only the owner can change its permissions. */
export function JobTitleDialog({
  open,
  onOpenChange,
  access,
  title,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  access: CompanyAccess;
  /** Undefined = create a new title. */
  title?: JobTitle;
}) {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  const create = useServerFn(createJobTitle);
  const update = useServerFn(updateJobTitle);
  const savePermissions = useServerFn(setJobTitlePermissions);

  const [name, setName] = useState(title?.name ?? "");
  const [description, setDescription] = useState(title?.description ?? "");
  const [permissions, setPermissions] = useState<Permission[]>(title?.permissions ?? []);
  const [error, setError] = useState<string | null>(null);

  const canEditDetails = title ? access.can("job_titles.edit") : access.can("job_titles.create");

  const mutation = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim();
      const desc = description.trim() || null;
      let id = title?.id;
      if (!title) {
        const created = await create({
          data: { companyId: access.companyId, name: trimmedName, description: desc },
        });
        id = created.id;
      } else if (
        canEditDetails &&
        (trimmedName !== title.name || desc !== (title.description ?? null))
      ) {
        await update({
          data: {
            companyId: access.companyId,
            jobTitleId: title.id,
            name: trimmedName,
            description: desc,
          },
        });
      }
      if (access.isOwner && id && !samePermissions(permissions, title?.permissions ?? [])) {
        await savePermissions({
          data: { companyId: access.companyId, jobTitleId: id, permissions },
        });
      }
    },
    onSuccess: async () => {
      toast.success(title ? t.jobTitles.saved : t.jobTitles.created);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["jobTitles", access.companyId] }),
        // Members holding this title get new effective permissions.
        queryClient.invalidateQueries({ queryKey: ["workspace"] }),
      ]);
      onOpenChange(false);
    },
    onError: async (err) => {
      setError(errorMessage(err, t));
      await queryClient.invalidateQueries({ queryKey: ["jobTitles", access.companyId] });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 80) return setError(t.jobTitles.nameInvalid);
    mutation.mutate();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !mutation.isPending && onOpenChange(o)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <DialogHeader>
            <DialogTitle>{title ? t.jobTitles.edit : t.jobTitles.create}</DialogTitle>
            <DialogDescription>{t.jobTitles.subtitle}</DialogDescription>
          </DialogHeader>
          <fieldset disabled={!canEditDetails || mutation.isPending} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="jt-name">{t.jobTitles.name}</Label>
              <Input
                id="jt-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="jt-desc">{t.jobTitles.description}</Label>
              <Textarea
                id="jt-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                rows={2}
              />
            </div>
          </fieldset>
          <div className="space-y-2">
            <Label>{t.jobTitles.permissions}</Label>
            {!access.isOwner && (
              <p className="text-xs text-muted-foreground">{t.jobTitles.ownerOnlyPermissions}</p>
            )}
            <PermissionMatrix
              idPrefix={title?.id ?? "new"}
              value={permissions}
              onChange={setPermissions}
              disabled={!access.isOwner || mutation.isPending}
            />
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" variant="hero" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {mutation.isPending ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
