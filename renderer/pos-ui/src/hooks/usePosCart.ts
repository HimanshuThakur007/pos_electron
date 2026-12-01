import { useState, useCallback, useEffect, useMemo } from "react";
import {
  type CartItem,
  isPPScheme,
  recalculateCart,
  createNewItem,
  validateStock,
  isSchemeBranchApplicable,
} from "../core/utils/posUtils";
import toast from "react-hot-toast";

export function usePosCart(
  scanInputRef: React.RefObject<HTMLInputElement | null>,
  userDetails?: any,
) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [tableFocusTrigger, setTableFocusTrigger] = useState(0);
  const [qtyFocusTrigger, setQtyFocusTrigger] = useState(0);

  const activeBranchCode =
    userDetails?.branchCode ||
    userDetails?.branch_code ||
    localStorage.getItem("branch_code") ||
    "";

  const safeRecalculate = useCallback(
    (items: any[]) => {
      const recalculated = recalculateCart(items, activeBranchCode);
      return recalculated.map((calcItem: any) => {
        const orig = items.find((i: any) => i.id === calcItem.id);
        const taxVal =
          orig?.tax !== undefined
            ? orig.tax
            : orig?.taxRate !== undefined
            ? orig.taxRate
            : calcItem.tax ?? calcItem.taxRate;
        return {
          ...calcItem,
          hsn_code:
            orig?.hsn_code !== undefined ? orig.hsn_code : calcItem.hsn_code,
          offer_type:
            orig?.offer_type !== undefined
              ? orig.offer_type
              : calcItem.offer_type,
          offerType:
            orig?.offerType !== undefined ? orig.offerType : calcItem.offerType,
          tax: taxVal,
          taxRate: taxVal,
        };
      });
    },
    [activeBranchCode],
  );

  // Clamp selectedIndex when cart changes
  useEffect(() => {
    if (cart.length > 0) {
      setSelectedIndex((prev) => Math.min(prev, cart.length - 1));
    } else {
      setSelectedIndex(0);
    }
  }, [cart.length]);

  const addToCart = useCallback(
    (product: any) => {
      const productMrp =
        Number(product.Lot_MRP ?? product.price ?? product.rate) || 0;

      setCart((prev) => {
        const existingInState = prev.find(
          (item) =>
            item.itemCode === product.itemCode && item.price === productMrp,
        );

        if (existingInState) {
          const newQty = existingInState.qty + 1;
          if (!validateStock(existingInState.stock, newQty)) return prev;

          const updated = prev.map((item) =>
            item.id === existingInState.id ? { ...item, qty: newQty } : item,
          );
          return safeRecalculate(updated);
        }

        const stock =
          Number(product.Stock_Qty ?? product.stock ?? product.qty) || 0;
        if (stock < 1) {
          toast.error("Out of stock!");
          setTimeout(() => scanInputRef.current?.focus(), 100);
          return prev;
        }

        const newItem = createNewItem(product);
        newItem.hsn_code = product.hsn_code || ""; // Explicitly retain hsn_code
        newItem.offer_type = product.offer_type || product.offerType || null;
        newItem.invoice_no = product.invoice_no || product.invoiceNo || "";
        newItem.invoiceNo = product.invoiceNo || product.invoice_no || "";
        newItem.created_at = product.created_at || product.invoiceDate || "";
        newItem.invoiceDate = product.invoiceDate || product.created_at || "";
        // newItem.offerType = product.offerType || product.offer_type || null;

        // If the scheme is restricted to another branch, remove it from the cart item completely
        if (
          !isSchemeBranchApplicable(
            newItem.scheme_branch_code,
            activeBranchCode,
          )
        ) {
          newItem.schm_type = undefined;
          newItem.schm_camp_grp = undefined;
          newItem.group_name = undefined;
          newItem.scheme_branch_code = undefined;
          newItem.offer_type = undefined as any;
          // newItem.offerType = undefined as any;
        }

        return safeRecalculate([...prev, newItem]);
      });
    },
    [scanInputRef, activeBranchCode, safeRecalculate],
  );

  const removeFromCart = useCallback(
    (id: string) => {
      const itemToDelete = cart.find((item) => item.id === id);

      if (itemToDelete) {
        const logData = {
          ...itemToDelete,
          branchCode: userDetails?.branchCode,
          terminalCode: userDetails?.terminalCode,
          cashierId: userDetails?.userId,
        };

        if ((window as any).posApi?.logDeletedItem) {
          (window as any).posApi.logDeletedItem(logData).catch(console.error);
        }
      }

      setCart((prev) => safeRecalculate(prev.filter((item) => item.id !== id)));
      setTimeout(() => scanInputRef.current?.focus(), 0);
    },
    [cart, scanInputRef, userDetails, safeRecalculate],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setTimeout(() => scanInputRef.current?.focus(), 0);
  }, [scanInputRef]);

  const updateQty = useCallback(
    (id: string, delta: number) => {
      setCart((prev) => {
        const itemInState = prev.find((i) => i.id === id);
        if (!itemInState) return prev;

        const newQty = itemInState.qty + delta;
        if (!validateStock(itemInState.stock, newQty)) return prev;

        const finalQty = Math.max(1, newQty);

        const updated = prev.map((item) =>
          item.id === id ? { ...item, qty: finalQty } : item,
        );
        return safeRecalculate(updated);
      });
    },
    [userDetails, safeRecalculate],
  );

  const handleQtyChange = useCallback(
    (id: string, val: string) => {
      const newQty = parseInt(val);
      setCart((prev) => {
        const itemInState = prev.find((i) => i.id === id);
        if (!itemInState) return prev;
        if (!validateStock(itemInState.stock, newQty)) return prev;

        const finalQty = isNaN(newQty) ? 0 : newQty;
        const updated = prev.map((item) =>
          item.id === id ? { ...item, qty: finalQty } : item,
        );
        return safeRecalculate(updated);
      });
    },
    [userDetails, safeRecalculate],
  );

  const handleQtyBlur = useCallback(
    (id: string, qty: number) => {
      if (qty <= 0) {
        setCart((prev) => {
          const updated = prev.map((item) =>
            item.id === id ? { ...item, qty: 1 } : item,
          );
          return safeRecalculate(updated);
        });
      }
    },
    [userDetails, safeRecalculate],
  );

  const totals = useMemo(() => {
    const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);
    const grossAmount = Number(
      cart.reduce((acc, item) => acc + item.price * item.qty, 0).toFixed(2),
    );
    const totalDiscount = Number(
      cart.reduce((acc, item) => acc + item.discount * item.qty, 0).toFixed(2),
    );
    const sumOfSubtotals = Number(
      cart
        .reduce((acc, item) => acc + (item.price - item.discount) * item.qty, 0)
        .toFixed(2),
    );
    const grandTotal = sumOfSubtotals;
    let totalTaxable = 0;
    let totalTaxGST = 0;
    let totalCGST = 0;
    let totalSGST = 0;

    cart.forEach((item) => {
      const lineTotal = (item.price - item.discount) * item.qty;
      const rate = item.tax || 0;
      const taxable = Number((lineTotal / (1 + rate / 100)).toFixed(2));
      const taxAmt = Number((lineTotal - taxable).toFixed(2));
      const cgst = Number((taxAmt / 2).toFixed(2));
      const sgst = Number((taxAmt / 2).toFixed(2));

      totalTaxable += taxable;
      totalTaxGST += taxAmt;
      totalCGST += cgst;
      totalSGST += sgst;
    });

    const taxableValue = Number(totalTaxable.toFixed(2));
    const roundedTotalTax = Number(totalTaxGST.toFixed(2));
    const roundedCGST = Number(totalCGST.toFixed(2));
    const roundedSGST = Number(totalSGST.toFixed(2));

    const roundedGrandTotal = Math.round(grandTotal);
    const roundOff = Number(
      (roundedGrandTotal - (taxableValue + roundedTotalTax)).toFixed(2),
    );
    // console.log(
    //   "tax",
    //   totalTax,
    //   "taxableValue",
    //   taxableValue,
    //   "grandTotal",
    //   grandTotal,
    //   "roundedGrandTotal",
    //   roundedGrandTotal,
    //   "roundOff",
    //   roundOff,
    //   "finalGrandTotal",
    //   finalGrandTotal,
    // );
    const totalPPAmount = cart.reduce(
      (acc, item) =>
        isPPScheme(item.schm_type, item.schm_camp_grp, item.group_name)
          ? acc + item.price * item.qty
          : acc,
      0,
    );

    return {
      totalQty,
      grossAmount,
      totalDiscount,
      taxableValue,
      totalTax: roundedTotalTax,
      totalCGST: roundedCGST,
      totalSGST: roundedSGST,
      totalIGST: 0,
      grandTotal,
      roundedGrandTotal,
      unroundedFinalTotal: grandTotal,
      roundOff,
      totalPPAmount,
    };
  }, [cart]);

  return {
    cart,
    setCart,
    selectedIndex,
    setSelectedIndex,
    addToCart,
    removeFromCart,
    clearCart,
    updateQty,
    handleQtyChange,
    handleQtyBlur,
    totals,
    tableFocusTrigger,
    setTableFocusTrigger,
    qtyFocusTrigger,
    setQtyFocusTrigger,
  };
}
