import { useState } from "react";
import toast from "react-hot-toast";
import { useApi } from "./useApi";

interface GiftVoucherValidationData {
  status: boolean;
  message?: string;
  data?: {
    balance: number;
    voucher_no: string;
  };
}

export function useGiftVoucher() {
  const [giftVoucher, setGiftVoucher] = useState<any>(null);
  const [gvInput, setGvInput] = useState("");
  const [isValidatingGv, setIsValidatingGv] = useState(false);
  const { get } = useApi();

  const handleValidateGv = async () => {
    if (!gvInput) return;
    setIsValidatingGv(true);
    try {
      const { data: response, error } = await get<GiftVoucherValidationData>(
        `gift-vouchers/${gvInput}/validate`,
      );

      console.log("Gift Voucher validation response:", {
        response,
        error,
      });

      if (error || !response?.status || !response.data) {
        toast.error(
          error || response?.message || "Invalid or expired voucher.",
        );
        setGiftVoucher(null);
        return;
      }
      toast.success(`Voucher validated! Balance: ₹${response.data.balance}`);
      setGiftVoucher(response.data);
    } catch (err: any) {
      toast.error(err.message || "Failed to validate voucher.");
    } finally {
      setIsValidatingGv(false);
    }
  };

  return {
    giftVoucher,
    setGiftVoucher,
    gvInput,
    setGvInput,
    isValidatingGv,
    handleValidateGv,
  };
}
