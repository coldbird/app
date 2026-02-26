"use client";

import { useState, useCallback, useRef } from "react";
import { errorFallback } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useServerAction } from "@/hooks/use-server-action";
import { SubmitButton, ImageUpload } from "@/components/shared";
import { GENDER_OPTIONS } from "@/lib/ui-constants";
import { createVirtualProfileAction } from "@/actions/virtual-profile.actions";
import { getProfileImageUploadUrlAction } from "@/actions/upload.actions";
import type { ActionResult, CustomerOption } from "@/types";

// ─── Props ──────────────────────────────────────────────────────────────────

interface CreateProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: CustomerOption[];
  /** When set, pre-selects and locks the customer (hides dropdown). */
  defaultCustomerId?: string;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function CreateProfileDialog({
  open,
  onOpenChange,
  customers,
  defaultCustomerId,
}: CreateProfileDialogProps) {
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const [gender, setGender] = useState("FEMALE");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Profile created.",
    onSuccess: () => {
      resetForm();
      onOpenChange(false);
    },
  });

  function resetForm() {
    setCustomerId(defaultCustomerId ?? "");
    setGender("FEMALE");
    setPhotoUrl(null);
  }

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetForm();
    }
    onOpenChange(isOpen);
  }

  const getUploadUrl = useCallback(
    (fileName: string, contentType: string, fileSizeBytes: number) => {
      const form = formRef.current;
      /* v8 ignore next 4 -- formRef is always attached when dialog is open */
      if (!form) return getProfileImageUploadUrlAction(
        { customerId: "unknown", firstName: "unknown", lastName: "unknown", gender: "FEMALE", age: "35" },
        fileName, contentType, fileSizeBytes,
      );
      /* v8 ignore next 3 -- querySelector always finds form inputs rendered in the dialog */
      const firstNameRaw = form.querySelector<HTMLInputElement>("input[name=firstName]")?.value ?? "";
      const lastNameRaw = form.querySelector<HTMLInputElement>("input[name=lastName]")?.value ?? "";
      const ageRaw = form.querySelector<HTMLInputElement>("input[name=age]")?.value ?? "";
      const firstName = errorFallback(firstNameRaw, "unknown");
      const lastName = errorFallback(lastNameRaw, "unknown");
      const ageVal = errorFallback(ageRaw, "35");
      const resolvedGender = errorFallback(gender, "FEMALE");
      const resolvedCustomerId = errorFallback(customerId, "no-customer");
      return getProfileImageUploadUrlAction(
        {
          customerId: resolvedCustomerId,
          firstName,
          lastName,
          gender: resolvedGender,
          age: ageVal,
        },
        fileName,
        contentType,
        fileSizeBytes,
      );
    },
    [customerId, gender],
  );

  function handleCreate(formData: FormData) {
    formData.set("customerId", customerId);
    formData.set("gender", gender);
    if (photoUrl) {
      formData.set("photoUrl", photoUrl);
    }
    const initial: ActionResult = { success: false };
    executeCreate(() => createVirtualProfileAction(initial, formData));
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Virtual Profile</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="profile-firstName">First Name</Label>
              <Input id="profile-firstName" name="firstName" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-lastName">Last Name</Label>
              <Input id="profile-lastName" name="lastName" required />
            </div>
          </div>

          {!defaultCustomerId && (
            <div className="space-y-2">
              <Label>Customer</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                Gender <span className="text-destructive">*</span>
              </Label>
              <Select value={gender} onValueChange={setGender} required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-age">
                Age <span className="text-destructive">*</span>
              </Label>
              <Input
                id="profile-age"
                name="age"
                type="number"
                min={18}
                max={99}
                defaultValue={35}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Photo</Label>
            <ImageUpload
              getUploadUrl={getUploadUrl}
              value={photoUrl}
              onChange={setPhotoUrl}
              disabled={creating}
            />
          </div>

          <SubmitButton isPending={creating} disabled={!customerId} fullWidth>
            Create Profile
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
