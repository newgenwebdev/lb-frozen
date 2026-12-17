"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DELIVERY_AREAS } from "@/lib/data/deliveryZones";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useAddressForm } from "@/lib/forms";
import { useAddAddressMutation, useUpdateAddressMutation } from "@/lib/queries";
import { Controller } from "react-hook-form";

interface AddressData {
  id?: string;
  address_name?: string;
  first_name?: string;
  last_name?: string;
  company?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  country_code?: string;
  phone?: string;
  is_default_shipping?: boolean;
  metadata?: Record<string, unknown>;
}

interface AddAddressDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
  editAddress?: AddressData | null;
  children?: React.ReactNode;
}

export function AddAddressDialog({ 
  open, 
  onOpenChange, 
  onSuccess,
  editAddress,
  children 
}: AddAddressDialogProps) {
  const t = useTranslations("AddressDialog");
  const tDeliveryArea = useTranslations("DeliveryArea");
  const { showToast } = useToast();

  // Unified open/close handling so the dialog reliably closes after submit in
  // both controlled (open/onOpenChange from parent) and uncontrolled
  // (<AddAddressDialog />) usage.
  const isControlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const dialogOpen = isControlled ? open : internalOpen;
  const setDialogOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  // React Hook Form
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useAddressForm(editAddress ?? undefined);
  
  const isDefaultAddress = watch("is_default_shipping") || false;
  
  // React Query mutations
  const addAddressMutation = useAddAddressMutation();
  const updateAddressMutation = useUpdateAddressMutation();

  // Reset form when dialog opens/closes or editAddress changes.
  // country_code must always be set — Zod requires it and the form has no
  // visible country input. We hard-code "my" since this is a Malaysia store.
  useEffect(() => {
    if (editAddress) {
      reset({
        first_name: editAddress.first_name || "",
        last_name: editAddress.last_name || "",
        city: editAddress.city || "",
        area: (editAddress.metadata?.area as string) || "",
        province: editAddress.province || "",
        company: editAddress.company || "",
        address_2: editAddress.address_2 || "",
        phone: editAddress.phone?.replace(/^\+60\s*/, "") || "",
        postal_code: editAddress.postal_code || "",
        address_1: editAddress.address_1 || "",
        country_code: editAddress.country_code || "my",
        is_default_shipping: editAddress.is_default_shipping || false,
      });
    } else {
      reset({
        first_name: "",
        last_name: "",
        city: "",
        area: "",
        province: "",
        company: "",
        address_2: "",
        phone: "",
        postal_code: "",
        address_1: "",
        country_code: "my",
        is_default_shipping: false,
      });
    }
  }, [editAddress, dialogOpen, reset]);

  const onSubmit = async (data: any) => {
    try {
      const addressPayload = {
        first_name: data.first_name,
        last_name: data.last_name,
        address_1: data.address_1,
        address_2: data.address_2,
        city: data.city,
        province: data.province,
        postal_code: data.postal_code,
        country_code: "my",
        phone: data.phone ? `+60${data.phone.replace(/^0/, "")}` : "",
        company: data.company,
        is_default_shipping: data.is_default_shipping,
        metadata: { area: data.area },
      };

      if (editAddress?.id) {
        // Update existing address
        await updateAddressMutation.mutateAsync({
          addressId: editAddress.id,
          address: addressPayload,
        });
        showToast(t("toast.updated"), "success");
      } else {
        // Add new address
        await addAddressMutation.mutateAsync(addressPayload);
        showToast(t("toast.added"), "success");
      }

      onSuccess?.();
      setDialogOpen(false);
    } catch (error) {
      console.error("Failed to save address:", error);
      showToast(t("toast.saveFailed"), "error");
    }
  };

  const dialogContent = (
    <DialogContent className="max-w-[95vw] lg:max-w-225 w-full max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="text-xl lg:text-2xl font-bold">
          {editAddress ? t("editTitle") : t("addTitle")}
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4 lg:space-y-6 mt-4 lg:mt-6">
        {/* First Name and Last Name */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
          <div className="space-y-2">
            <Label htmlFor="first_name" className="text-xs lg:text-sm font-medium">
              {t("firstName")}
            </Label>
            <Input
              id="first_name"
              placeholder={t("firstNamePlaceholder")}
              {...register("first_name")}
              className="h-10 lg:h-12 px-3 py-2 text-sm lg:text-base"
            />
            {errors.first_name && (
              <p className="text-xs text-red-500">{errors.first_name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="last_name" className="text-xs lg:text-sm font-medium">
              {t("lastName")}
            </Label>
            <Input
              id="last_name"
              placeholder={t("lastNamePlaceholder")}
              {...register("last_name")}
              className="h-10 lg:h-12 px-3 py-2 text-sm lg:text-base"
            />
            {errors.last_name && (
              <p className="text-xs text-red-500">{errors.last_name.message}</p>
            )}
          </div>
        </div>

        {/* City and State */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
          <div className="space-y-2">
            <Label htmlFor="city" className="text-xs lg:text-sm font-medium">
              {t("city")}
            </Label>
            <Controller
              name="city"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-10! lg:h-12! w-full px-3! py-2! text-sm lg:text-base">
                    <SelectValue placeholder={t("selectCity")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Kuala Lumpur">{t("cities.Kuala Lumpur")}</SelectItem>
                    <SelectItem value="Penang">{t("cities.Penang")}</SelectItem>
                    <SelectItem value="Johor Bahru">{t("cities.Johor Bahru")}</SelectItem>
                    <SelectItem value="Ipoh">{t("cities.Ipoh")}</SelectItem>
                    <SelectItem value="Shah Alam">{t("cities.Shah Alam")}</SelectItem>
                    <SelectItem value="Petaling Jaya">{t("cities.Petaling Jaya")}</SelectItem>
                    <SelectItem value="Subang Jaya">{t("cities.Subang Jaya")}</SelectItem>
                    <SelectItem value="Kota Kinabalu">{t("cities.Kota Kinabalu")}</SelectItem>
                    <SelectItem value="Kuching">{t("cities.Kuching")}</SelectItem>
                    <SelectItem value="Melaka">{t("cities.Melaka")}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.city && (
              <p className="text-xs text-red-500">{errors.city.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="province" className="text-xs lg:text-sm font-medium">
              {t("state")}
            </Label>
            <Controller
              name="province"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-10! lg:h-12! w-full px-3! py-2! text-sm lg:text-base">
                    <SelectValue placeholder={t("selectState")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Kuala Lumpur">{t("states.Kuala Lumpur")}</SelectItem>
                    <SelectItem value="Selangor">{t("states.Selangor")}</SelectItem>
                    <SelectItem value="Penang">{t("states.Penang")}</SelectItem>
                    <SelectItem value="Johor">{t("states.Johor")}</SelectItem>
                    <SelectItem value="Perak">{t("states.Perak")}</SelectItem>
                    <SelectItem value="Sabah">{t("states.Sabah")}</SelectItem>
                    <SelectItem value="Sarawak">{t("states.Sarawak")}</SelectItem>
                    <SelectItem value="Melaka">{t("states.Melaka")}</SelectItem>
                    <SelectItem value="Negeri Sembilan">{t("states.Negeri Sembilan")}</SelectItem>
                    <SelectItem value="Pahang">{t("states.Pahang")}</SelectItem>
                    <SelectItem value="Kedah">{t("states.Kedah")}</SelectItem>
                    <SelectItem value="Kelantan">{t("states.Kelantan")}</SelectItem>
                    <SelectItem value="Terengganu">{t("states.Terengganu")}</SelectItem>
                    <SelectItem value="Perlis">{t("states.Perlis")}</SelectItem>
                    <SelectItem value="Putrajaya">{t("states.Putrajaya")}</SelectItem>
                    <SelectItem value="Labuan">{t("states.Labuan")}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.province && (
              <p className="text-xs text-red-500">{errors.province.message}</p>
            )}
          </div>
        </div>

        {/* Delivery Area */}
        <div className="space-y-2">
          <Label htmlFor="area" className="text-xs lg:text-sm font-medium">
            {t("deliveryArea")}
          </Label>
          <Controller
            name="area"
            control={control}
            render={({ field }) => (
              <Select value={field.value || ""} onValueChange={field.onChange}>
                <SelectTrigger className="h-10! lg:h-12! w-full px-3! py-2! text-sm lg:text-base">
                  <SelectValue placeholder={t("selectDeliveryArea")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{tDeliveryArea("zoneLabel", { zone: "A", price: "RM18.00" })}</SelectLabel>
                    {DELIVERY_AREAS.filter((a) => a.zone === "A").map((a) => (
                      <SelectItem key={a.name} value={a.name}>{a.name}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>{tDeliveryArea("zoneLabel", { zone: "B", price: "RM20.00" })}</SelectLabel>
                    {DELIVERY_AREAS.filter((a) => a.zone === "B").map((a) => (
                      <SelectItem key={a.name} value={a.name}>{a.name}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>{tDeliveryArea("zoneLabel", { zone: "C", price: "RM23.00" })}</SelectLabel>
                    {DELIVERY_AREAS.filter((a) => a.zone === "C").map((a) => (
                      <SelectItem key={a.name} value={a.name}>{a.name}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          {errors.area && (
            <p className="text-xs text-red-500">{errors.area.message}</p>
          )}
        </div>

        {/* Building Type and Building Number */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
          <div className="space-y-2">
            <Label htmlFor="company" className="text-xs lg:text-sm font-medium">
              {t("buildingType")}
            </Label>
            <Controller
              name="company"
              control={control}
              render={({ field }) => (
                <Select value={field.value || ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-10! lg:h-12! w-full px-3! py-2! text-sm lg:text-base">
                    <SelectValue placeholder={t("selectBuildingType")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Apartment">{t("buildingTypes.Apartment")}</SelectItem>
                    <SelectItem value="House">{t("buildingTypes.House")}</SelectItem>
                    <SelectItem value="Office">{t("buildingTypes.Office")}</SelectItem>
                    <SelectItem value="Condominium">{t("buildingTypes.Condominium")}</SelectItem>
                    <SelectItem value="Townhouse">{t("buildingTypes.Townhouse")}</SelectItem>
                    <SelectItem value="Shop">{t("buildingTypes.Shop")}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address_2" className="text-xs lg:text-sm font-medium">
              {t("unitNumber")}
            </Label>
            <Input
              id="address_2"
              placeholder="12A"
              {...register("address_2")}
              className="h-10 lg:h-12 px-3 py-2 text-sm lg:text-base"
            />
          </div>
        </div>

        {/* Phone Number and Zip Code */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-xs lg:text-sm font-medium">
              {t("phoneNumber")}
            </Label>
            <div className="flex gap-2">
              <div className="flex items-center gap-2 px-2 lg:px-3 border rounded-xs bg-lb-paper h-10 lg:h-12">
                <span className="text-base lg:text-lg">🇲🇾</span>
                <span className="text-xs lg:text-sm font-medium">+60</span>
              </div>
              <Input
                id="phone"
                placeholder="12-3456 7890"
                {...register("phone")}
                className="h-10 lg:h-12 px-3 py-2 flex-1 text-sm lg:text-base"
              />
            </div>
            {errors.phone && (
              <p className="text-xs text-red-500">{errors.phone.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="postal_code" className="text-xs lg:text-sm font-medium">
              {t("zipCode")}
            </Label>
            <Input
              id="postal_code"
              placeholder="50050"
              {...register("postal_code")}
              className="h-10 lg:h-12 px-3 py-2 text-sm lg:text-base"
            />
            {errors.postal_code && (
              <p className="text-xs text-red-500">{errors.postal_code.message}</p>
            )}
          </div>
        </div>

        {/* Full Address */}
        <div className="space-y-2">
          <Label htmlFor="address_1" className="text-xs lg:text-sm font-medium">
            {t("fullAddress")}
          </Label>
          <Textarea
            id="address_1"
            placeholder={t("fullAddressPlaceholder")}
            {...register("address_1")}
            className="min-h-24 lg:min-h-30 resize-none text-sm lg:text-base"
          />
          {errors.address_1 && (
            <p className="text-xs text-red-500">{errors.address_1.message}</p>
          )}
        </div>

        {/* Set as default address and Confirm Button */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 lg:gap-0 pt-3 lg:pt-4">
          <div className="flex items-center gap-3">
            <Controller
              name="is_default_shipping"
              control={control}
              render={({ field }) => (
                <Switch
                  id="default-address"
                  checked={field.value ?? false}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <Label htmlFor="default-address" className="text-sm lg:text-base font-medium cursor-pointer">
              {t("setDefault")}
            </Label>
          </div>
          <Button
            className="w-full lg:w-auto px-6 lg:px-8 py-5 lg:py-6 text-sm lg:text-base text-white font-semibold rounded-xs disabled:opacity-50"
            style={{
              background: "#E8453C",
            }}
            onClick={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? t("saving") : (editAddress ? t("updateButton") : t("confirmButton"))}
          </Button>
        </div>
      </div>
    </DialogContent>
  );

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          {children || (
            <button className="text-lb-cold font-medium hover:text-lb-cold flex items-center gap-1 text-sm lg:text-base">
              <span className="text-xl">+</span> {t("newAddress")}
            </button>
          )}
        </DialogTrigger>
      )}
      {dialogContent}
    </Dialog>
  );
}
