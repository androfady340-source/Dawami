import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, LocateFixed, Loader2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/app/RouteStates";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/app-errors";
import { DEFAULT_RADIUS_M, mapUrl, MAX_RADIUS_M, MIN_RADIUS_M } from "@/lib/attendance";
import {
  deleteWorkLocation,
  saveWorkLocation,
  type WorkLocation,
} from "@/lib/attendance.functions";
import { formatDistance } from "@/lib/format";
import { GeoError, geoMessage, readGps } from "@/lib/geolocation";
import { usePreferences } from "@/lib/preferences";

type DialogState = { mode: "create" } | { mode: "edit"; location: WorkLocation } | null;

export function WorkLocations({
  companyId,
  locations,
  canManage,
}: {
  companyId: string;
  locations: WorkLocation[];
  canManage: boolean;
}) {
  const { t, fmt, lang } = usePreferences();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<WorkLocation | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">{t.attendance.locations.subtitle}</p>
        {canManage && (
          <Button variant="hero" onClick={() => setDialog({ mode: "create" })}>
            <Plus />
            {t.attendance.locations.add}
          </Button>
        )}
      </div>

      {locations.length === 0 ? (
        <EmptyState icon={<MapPin />} message={t.attendance.locations.empty} />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2" data-testid="work-locations">
          {locations.map((l) => (
            <li key={l.id} className="flex items-start gap-3 rounded-lg border p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <MapPin className="size-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="min-w-0 max-w-full truncate font-medium">{l.name}</p>
                  <Badge variant={l.isActive ? "secondary" : "outline"}>
                    {l.isActive ? t.attendance.locations.on : t.attendance.locations.off}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {fmt(t.attendance.locations.within, { radius: formatDistance(l.radiusM, lang) })}
                </p>
                <a
                  href={mapUrl(l.latitude, l.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary underline-offset-4 hover:underline"
                  dir="ltr"
                >
                  {l.latitude.toFixed(5)}, {l.longitude.toFixed(5)}
                  <ExternalLink className="size-3" />
                </a>
              </div>
              {canManage && (
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`${t.attendance.locations.edit}: ${l.name}`}
                    onClick={() => setDialog({ mode: "edit", location: l })}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                    aria-label={`${t.attendance.locations.delete}: ${l.name}`}
                    onClick={() => setToDelete(l)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {dialog && (
        <LocationDialog
          key={dialog.mode === "edit" ? dialog.location.id : "new"}
          companyId={companyId}
          {...(dialog.mode === "edit" ? { location: dialog.location } : {})}
          onClose={() => setDialog(null)}
        />
      )}
      <DeleteLocationDialog
        companyId={companyId}
        location={toDelete}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}

function LocationDialog({
  companyId,
  location,
  onClose,
}: {
  companyId: string;
  location?: WorkLocation;
  onClose: () => void;
}) {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  const save = useServerFn(saveWorkLocation);
  const [name, setName] = useState(location?.name ?? "");
  const [latitude, setLatitude] = useState(location ? String(location.latitude) : "");
  const [longitude, setLongitude] = useState(location ? String(location.longitude) : "");
  const [radius, setRadius] = useState(String(location?.radiusM ?? DEFAULT_RADIUS_M));
  const [isActive, setIsActive] = useState(location?.isActive ?? true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: Parameters<typeof save>[0]["data"]) => save({ data: payload }),
    onSuccess: async () => {
      toast.success(t.attendance.locations.saved);
      await queryClient.invalidateQueries({ queryKey: ["attendance", companyId] });
      onClose();
    },
    onError: (err) => setError(errorMessage(err, t)),
  });

  async function fillCurrentLocation() {
    setError(null);
    setLocating(true);
    try {
      const gps = await readGps();
      setLatitude(gps.latitude.toFixed(6));
      setLongitude(gps.longitude.toFixed(6));
    } catch (err) {
      setError(geoMessage(err instanceof GeoError ? err.code : "unavailable", t.attendance));
    } finally {
      setLocating(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const lat = Number(latitude);
    const lng = Number(longitude);
    const r = Number(radius);
    const trimmed = name.trim();
    if (
      trimmed.length < 2 ||
      trimmed.length > 80 ||
      latitude.trim() === "" ||
      longitude.trim() === "" ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180 ||
      !Number.isInteger(r) ||
      r < MIN_RADIUS_M ||
      r > MAX_RADIUS_M
    ) {
      setError(t.attendance.locations.invalid);
      return;
    }
    mutation.mutate({
      companyId,
      locationId: location?.id ?? null,
      name: trimmed,
      latitude: lat,
      longitude: lng,
      radiusM: r,
      isActive,
    });
  }

  const busy = mutation.isPending;
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={onSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>
              {location ? t.attendance.locations.edit : t.attendance.locations.add}
            </DialogTitle>
            <DialogDescription>{t.attendance.locations.subtitle}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="loc-name">{t.attendance.locations.name}</Label>
            <Input
              id="loc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="h-11"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="loc-lat">{t.attendance.locations.latitude}</Label>
              <Input
                id="loc-lat"
                inputMode="decimal"
                dir="ltr"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="loc-lng">{t.attendance.locations.longitude}</Label>
              <Input
                id="loc-lng"
                inputMode="decimal"
                dir="ltr"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="h-11"
              />
            </div>
          </div>
          <Button type="button" variant="outline" onClick={fillCurrentLocation} disabled={locating || busy}>
            {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
            {locating ? t.attendance.locating : t.attendance.locations.useCurrent}
          </Button>

          <div className="space-y-2">
            <Label htmlFor="loc-radius">{t.attendance.locations.radius}</Label>
            <Input
              id="loc-radius"
              type="number"
              inputMode="numeric"
              min={MIN_RADIUS_M}
              max={MAX_RADIUS_M}
              step={1}
              dir="ltr"
              value={radius}
              onChange={(e) => setRadius(e.target.value)}
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">{t.attendance.locations.radiusHint}</p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="loc-active" className="cursor-pointer">
              {t.attendance.locations.active}
            </Label>
            <Switch id="loc-active" checked={isActive} onCheckedChange={setIsActive} />
          </div>

          {error && (
            <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
              {t.common.cancel}
            </Button>
            <Button type="submit" variant="hero" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {busy ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteLocationDialog({
  companyId,
  location,
  onClose,
}: {
  companyId: string;
  location: WorkLocation | null;
  onClose: () => void;
}) {
  const { t, fmt } = usePreferences();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteWorkLocation);
  const mutation = useMutation({
    mutationFn: (locationId: string) => remove({ data: { companyId, locationId } }),
    onSuccess: async () => {
      toast.success(t.attendance.locations.deleted);
      await queryClient.invalidateQueries({ queryKey: ["attendance", companyId] });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err, t)),
  });
  return (
    <AlertDialog
      open={location !== null}
      onOpenChange={(o) => !o && !mutation.isPending && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {fmt(t.attendance.locations.deleteTitle, { name: location?.name ?? "" })}
          </AlertDialogTitle>
          <AlertDialogDescription>{t.attendance.locations.deleteBody}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>{t.common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={mutation.isPending}
            onClick={(e) => {
              e.preventDefault();
              if (location) mutation.mutate(location.id);
            }}
          >
            {mutation.isPending && <Loader2 className="animate-spin" />}
            {t.attendance.locations.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
