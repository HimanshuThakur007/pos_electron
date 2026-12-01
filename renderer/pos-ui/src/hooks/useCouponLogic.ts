import { useState, useCallback, useEffect } from "react";
import toast from "react-hot-toast";
import { useApi } from "./useApi";

export function useCouponLogic(cart: any[], branchCode: string) {
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const { post } = useApi();

  const cartTotal = cart.reduce(
    (acc, item) => acc + (item.price - item.discount) * item.qty,
    0,
  );

  // Automatically remove coupon if cart value drops below the coupon amount
  useEffect(() => {
    if (appliedCoupon) {
      const minAmount = Number(
        appliedCoupon.details?.coupon?.min_amount ||
          appliedCoupon.details?.min_amount ||
          appliedCoupon.amount,
      );
      if (cart.length === 0) {
        setAppliedCoupon(null);
      } else if (cartTotal < minAmount || cartTotal <= appliedCoupon.amount) {
        setAppliedCoupon(null);
        toast.error(
          `Coupon ${appliedCoupon.code} removed as cart value dropped below minimum required amount!`,
        );
      }
    }
  }, [cartTotal, cart.length, appliedCoupon]);

  const handleApplyCoupon = useCallback(
    async (code: string) => {
      if (cart.length === 0) {
        toast.error("Add items to cart first!");
        return;
      }

      if (!branchCode) {
        toast.error("Branch code is missing!");
        return;
      }

      const toastId = toast.loading("Validating coupon...");

      try {
        const { data, error } = await post("discount-coupon/validate", {
          coupon_no: code,
          cart_total: cartTotal,
          branch_code: branchCode,
        });

        if (error) {
          toast.error(error || "Invalid coupon code!", { id: toastId });
          return;
        }

        // Try to handle nested data payload if API wraps it, or straight from the response
        const responseData = (data as any)?.data || data;

        if (responseData?.valid === false) {
          toast.error(responseData?.message || "Invalid coupon code!", {
            id: toastId,
          });
          return;
        }

        const couponDetails = responseData?.coupon || responseData;
        const couponAmount = Number(
          couponDetails?.scheme_amount ||
            couponDetails?.amount ||
            couponDetails?.discount_amount ||
            couponDetails?.discount ||
            couponDetails?.coupon_amount ||
            0,
        );

        if (couponAmount <= 0) {
          toast.error(
            responseData?.message || "Invalid coupon or zero discount!",
            { id: toastId },
          );
          return;
        }

        const minAmount = Number(couponDetails?.min_amount || 0);

        if (cartTotal < minAmount) {
          toast.error(
            `Cart value must be at least ₹${minAmount.toFixed(
              2,
            )} to apply this coupon!`,
            { id: toastId },
          );
          return;
        }

        if (cartTotal <= couponAmount) {
          toast.error(
            `Cart value must be greater than ₹${couponAmount.toFixed(
              2,
            )} to apply this coupon!`,
            { id: toastId },
          );
          return;
        }

        setAppliedCoupon({ code, amount: couponAmount, details: responseData });
        toast.success(`Coupon ${code} applied successfully!`, { id: toastId });
      } catch (e: any) {
        console.error("Coupon validation error:", e);
        toast.error("Failed to validate coupon", { id: toastId });
      }
    },
    [cart.length, cartTotal, branchCode, post],
  );

  const handleRemoveCoupon = useCallback(() => {
    setAppliedCoupon(null);
    toast.success("Coupon removed!");
  }, []);

  const clearCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  return {
    appliedCoupon,
    handleApplyCoupon,
    handleRemoveCoupon,
    clearCoupon,
  };
}
