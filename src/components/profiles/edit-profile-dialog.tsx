"use client";

import { useState, useCallback, useRef, useEffect } from "react";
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
import { updateVirtualProfileAction } from "@/actions/virtual-profile.actions";
import { getProfileImageUploadUrlAction } from "@/actions/upload.actions";
import type { ActionResult } from "@/types";
import type { ProfileRow } from "@/types/ui.types";

// ─── Props ──────────────────────────────────────────────────────────────────

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ProfileRow;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function EditProfileDialog({
  open,
  onOpenChange,
  profile,
}: EditProfileDialogProps) {
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [gender, setGender] = useState(profile.gender ?? "FEMALE");
  const [age, setAge] = useState(profile.age?.toString() ?? "35");
  const [photoUrl, setPhotoUrl] = useState<string | null>(profile.photoUrl);
  const formRef = useRef<HTMLFormElement>(null);

  // Re-sync state when profile changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: sync form state when profile prop changes
    setFirstName(profile.firstName);
    setLastName(profile.lastName);
    setGender(profile.gender ?? "FEMALE");
    setAge(profile.age?.toString() ?? "35");
    setPhotoUrl(profile.photoUrl);
  }, [profile]);

  const { execute: executeUpdate, isPending: updating } = useServerAction({
    successMessage: "Profile updated.",
    onSuccess: () => {
      onOpenChange(false);
    },
  });

  const getUploadUrl = useCallback(
    (fileName: string, contentType: string, fileSizeBytes: number) => {
      const resolvedGender = errorFallback(gender, "FEMALE");
      const resolvedAge = errorFallback(age, "35");
      return getProfileImageUploadUrlAction(
        {
          customerId: profile.customerId,
          firstName,
          lastName,
          gender: resolvedGender,
          age: resolvedAge,
        },
        fileName,
        contentType,
        fileSizeBytes,
      );
    },
    [profile.customerId, firstName, lastName, gender, age],
  );

  function handleUpdate(formData: FormData) {
    formData.set("id", profile.id);
    formData.set("gender", gender);
    if (photoUrl) {
      formData.set("photoUrl", photoUrl);
    }
    const initial: ActionResult = { success: false };
    executeUpdate(() => updateVirtualProfileAction(initial, formData));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-profile-firstName">First Name</Label>
              <Input
                id="edit-profile-firstName"
                name="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-profile-lastName">Last Name</Label>
              <Input
                id="edit-profile-lastName"
                name="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
              />
            </div>
          </div>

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
              <Label htmlFor="edit-profile-age">
                Age <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-profile-age"
                name="age"
                type="number"
                min={18}
                max={99}
                value={age}
                onChange={(e) => setAge(e.target.value)}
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
              disabled={updating}
            />
          </div>

          <SubmitButton isPending={updating} fullWidth>
            Save Changes
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
