import React, { useState, useEffect, useRef } from "react";
import BaseModal from "../common/BaseModal";
import { Wallet, CreditCard, Layers, QrCode, Ticket } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { showDialog } from "../common/GlobalAlert";
import {
  modeStyles,
  type ClassicPaymentModalProps,
} from "./payment/paymentModalTypes";
import { getReversedTerminalCode } from "./payment/edcUtils";
import { callPaytmEcrApi } from "./payment/paytmEcrService";

export default function ClassicPaymentModal({
  show,
  onClose,
  tenderMode,
  setTenderMode,
  amountReceived,
  setAmountReceived,
  transactionRef,
  setTransactionRef,
  grandTotal,
  roundOff = 0,
  isSavingBill,
  giftVoucher,
  setGiftVoucher,
  gvInput,
  setGvInput,
  onValidateGv,
  isValidatingGv,
  onConfirm,
  invoiceNo,
}: ClassicPaymentModalProps) {
  const { post } = useApi();
  const inputRef = useRef<HTMLInputElement>(null);

  // Split Mode State
  const [cardAmount, setCardAmount] = useState("");
  const [upiAmount, setUpiAmount] = useState("");
  const [cardRef, setCardRef] = useState("");
  const [upiRef, setUpiRef] = useState("");
  const [gvAmount, setGvAmount] = useState("");

  const parsedCard = parseFloat(cardAmount) || 0;
  const parsedUpi = parseFloat(upiAmount) || 0;
  const parsedGv = parseFloat(gvAmount) || 0;
  const calcCash = Math.max(0, grandTotal - parsedCard - parsedUpi - parsedGv);

  const received = parseFloat(amountReceived) || 0;
  const balance = received - grandTotal;

  const gvInputRegex = /^GV-\d{8}-\d{4}$/;
  const isGvInputValid = gvInputRegex.test(gvInput || "");

  useEffect(() => {
    if (giftVoucher?.balance) {
      // Calculate remaining amount before applying GV
      const remainingTotal = grandTotal - parsedCard - parsedUpi;
      // Apply the lesser of voucher balance or remaining total
      const amountToApply = Math.min(giftVoucher.balance, remainingTotal);
      setGvAmount(amountToApply > 0 ? amountToApply.toFixed(2) : "");
    }
  }, [giftVoucher]);

  useEffect(() => {
    if (show) {
      setAmountReceived(grandTotal.toString());

      // Clear split payment fields when modal opens or mode changes
      setCardAmount("");
      setUpiAmount("");
      setCardRef("");
      setUpiRef("");
      setGvAmount("");

      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 100);
    }
  }, [show, tenderMode, grandTotal]);



  // EDC State
  const [edcList, setEdcList] = useState<any[]>([]);
  const [selectedEdc, setSelectedEdc] = useState<any>(null);
  const [selectedSplitCardEdc, setSelectedSplitCardEdc] = useState<any>(null);
  const [selectedSplitUpiEdc, setSelectedSplitUpiEdc] = useState<any>(null);

  useEffect(() => {
    if (show) {
      const fetchEdcData = async () => {
        const currentTerminal = (
          localStorage.getItem("terminal_code") ||
          localStorage.getItem("ofline_terminal") ||
          "A"
        )
          .trim()
          .toUpperCase();

        const targetCode = getReversedTerminalCode(currentTerminal);

        const selectDefaultEdc = (list: any[]) => {
          if (!Array.isArray(list) || list.length === 0) return null;
          // Match EDC where reversed code equals targetCode (e.g. Z for POS terminal A) or direct match
          const matched =
            list.find((item: any) => {
              const rawCode = (item.terminal_code || item.terminal_name || "")
                .toString()
                .trim()
                .toUpperCase();
              const revCode = getReversedTerminalCode(rawCode);
              return revCode === targetCode || rawCode === targetCode;
            }) ||
            list.find((item: any) => {
              const rawCode = (item.terminal_code || item.terminal_name || "")
                .toString()
                .trim()
                .toUpperCase();
              return rawCode === currentTerminal;
            }) ||
            list[0];
          return matched;
        };

        const normalizeList = (rawList: any[]) => {
          if (!Array.isArray(rawList)) return [];
          return rawList.map((item: any, idx: number) => ({
            ...item,
            __unique_id: `edc_row_${idx}_${item._local_id || item.id || item.tid || item.terminal_code || idx}`,
          }));
        };

        try {
          let res: any = null;
          if ((window as any).posApi?.getAllEdcConfigs) {
            res = await (window as any).posApi.getAllEdcConfigs();
          } else if ((window as any).electronAPI?.invoke) {
            res = await (window as any).electronAPI.invoke(
              "get-all-edc-configs",
            );
          } else if ((window as any).posApi?.getEdcConfig) {
            res = await (window as any).posApi.getEdcConfig();
          }

          let list: any[] = [];
          if (Array.isArray(res)) {
            list = res;
          } else if (res && Array.isArray((res as any).data)) {
            list = (res as any).data;
          } else if (res && typeof res === "object") {
            list = [res];
          }

          if (list.length > 0) {
            const normalized = normalizeList(list);
            setEdcList(normalized);
            const def = selectDefaultEdc(normalized);
            setSelectedEdc(def);
            setSelectedSplitCardEdc(def);
            setSelectedSplitUpiEdc(def);
          } else {
            setEdcList([]);
            setSelectedEdc(null);
            setSelectedSplitCardEdc(null);
            setSelectedSplitUpiEdc(null);
          }
        } catch (err) {
          console.error("Error fetching EDC config from local DB:", err);
          setEdcList([]);
          setSelectedEdc(null);
          setSelectedSplitCardEdc(null);
          setSelectedSplitUpiEdc(null);
        }
      };
      fetchEdcData();
    }
  }, [show]);

  const formatEdcOption = (item: any) => {
    if (!item) return "";
    const rawCode = (
      item.terminal_code ||
      item.terminal_name ||
      "A"
    ).toString();
    const displayCode = getReversedTerminalCode(rawCode);
    const provider = item.provider || "Paytm";
    const tid = item.tid || "";
    return `[${displayCode}] ${displayCode} - ${provider}${tid ? ` (TID:${tid})` : ""}`;
  };

  const renderEdcSummary = (item: any) => {
    if (!item) return null;
    const rawCode = (
      item.terminal_code ||
      item.terminal_name ||
      "A"
    ).toString();
    const displayCode = getReversedTerminalCode(rawCode);
    const mid = item.mid || "";
    const tid = item.tid || "";

    return (
      <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-mono shadow-xs border border-slate-700 select-none">
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <span className="font-bold text-blue-400">
            Selected: {displayCode}
          </span>
          <span className="text-slate-500">|</span>
          <span>
            MID: <strong className="text-amber-300">{mid || "N/A"}</strong>
          </span>
          <span className="text-slate-500">|</span>
          <span>
            TID: <strong className="text-emerald-400">{tid || "N/A"}</strong>
          </span>
        </div>
      </div>
    );
  };

  const [isProcessingEcr, setIsProcessingEcr] = useState(false);
  const [ecrStatusMessage, setEcrStatusMessage] = useState<string | null>(null);

  const handleCallPaytmEcrApi = async (
    edcItem: any,
    amount: number,
    mode: "CARD" | "UPI",
    invNo: string,
  ) => {
    return callPaytmEcrApi(
      post,
      edcItem,
      amount,
      mode,
      invNo,
      setEcrStatusMessage,
    );
  };

  const [useEdc, setUseEdc] = useState<boolean>(() => {
    const saved = localStorage.getItem("payment_modal_use_edc");
    if (saved !== null) {
      return saved === "true";
    }
    return true;
  });

  const updateUseEdc = (val: boolean) => {
    setUseEdc(val);
    const strVal = val ? "true" : "false";
    localStorage.setItem("payment_modal_use_edc", strVal);
    try {
      if ((window as any).posApi?.saveAppSetting) {
        (window as any).posApi.saveAppSetting("payment_modal_use_edc", strVal);
      } else if ((window as any).electronAPI?.invoke) {
        (window as any).electronAPI.invoke(
          "save-app-setting",
          "payment_modal_use_edc",
          strVal,
        );
      }
    } catch (err) {
      console.error("Error saving payment_modal_use_edc to SQLite:", err);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const fetchSavedSetting = async () => {
      try {
        let saved: string | null = null;
        if ((window as any).posApi?.getAppSetting) {
          saved = await (window as any).posApi.getAppSetting(
            "payment_modal_use_edc",
          );
        } else if ((window as any).electronAPI?.invoke) {
          saved = await (window as any).electronAPI.invoke(
            "get-app-setting",
            "payment_modal_use_edc",
          );
        }

        if (
          isMounted &&
          saved !== null &&
          saved !== undefined &&
          saved !== ""
        ) {
          const val = saved === "true";
          setUseEdc(val);
          localStorage.setItem("payment_modal_use_edc", saved);
        }
      } catch (err) {
        console.error("Error loading payment_modal_use_edc from SQLite:", err);
      }
    };

    const checkOfflineAndSwitch = () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setUseEdc(false);
      }
    };

    if (show) {
      fetchSavedSetting().then(() => {
        if (isMounted) {
          checkOfflineAndSwitch();
        }
      });
    }

    window.addEventListener("offline", checkOfflineAndSwitch);
    window.addEventListener("online", checkOfflineAndSwitch);

    return () => {
      isMounted = false;
      window.removeEventListener("offline", checkOfflineAndSwitch);
      window.removeEventListener("online", checkOfflineAndSwitch);
    };
  }, [show]);

  const handleConfirmClick = async () => {
    if (isSavingBill || isProcessingEcr) return;

    const currentInvoiceNo =
      invoiceNo ||
      localStorage.getItem("last_doc_no") ||
      `S080A27000${Math.floor(1000 + Math.random() * 9000)}`;

    if (tenderMode === "card") {
      if (useEdc) {
        setIsProcessingEcr(true);
        setEcrStatusMessage("Initiating Paytm Card ECR...");
        const res = await handleCallPaytmEcrApi(
          selectedEdc,
          grandTotal,
          "CARD",
          currentInvoiceNo,
        );
        setIsProcessingEcr(false);
        setEcrStatusMessage(null);

        if (!res.success) {
          onClose();
          showDialog(
            res.error ||
              "Paytm ECR Card Payment Failed. Transaction not saved to database.",
            "error",
            "Paytm ECR Card Error",
          );
          return; // STOP! DO NOT SAVE TO DB!
        }

        const statusData = res.data || {};
        const rrnVal =
          statusData.retrievalReferenceNo ||
          statusData.rrn ||
          statusData.bankRrn ||
          statusData.paytmRrn ||
          statusData.pgTxnId ||
          res.merchantTxnId ||
          transactionRef;
        const cardNo =
          statusData.issuerMaskCardNo ||
          statusData.cardNo ||
          statusData.maskedCardNo ||
          statusData.cardNumber ||
          "";

        const payments = [
          {
            mode: "card",
            amount: grandTotal,
            rrn: rrnVal,
            paytm_rrn: rrnVal,
            merchant_txn_id: res.merchantTxnId,
            paytm_merchant_txn_id: res.merchantTxnId,
            paytm_mid: res.mid,
            edc_mid: res.mid,
            paytm_tid: res.tid,
            edc_tid: res.tid,
            txn_time: res.txnTime,
            paytm_response_code:
              statusData.responseCode ||
              statusData.statusCode ||
              statusData.resultInfo?.resultCode ||
              null,
            paytm_response_msg:
              statusData.message || statusData.resultInfo?.resultMsg || null,
            issuer_masked_card_no: cardNo || null,
            issuing_bank_name:
              statusData.issuingBankName ||
              statusData.bankName ||
              statusData.issuingBank ||
              null,
            pay_method: statusData.payMethod || statusData.paymentMode || "CARD",
            auth_code: statusData.authCode || null,
            card_last4:
              statusData.lastFourDigitsCard || (cardNo ? cardNo.slice(-4) : null),
            status: "success",
            ecr_response: statusData,
          },
        ];
        onConfirm(payments);
      } else {
        // MANUAL CARD PAYMENT (WITHOUT EDC)
        const payments = [
          {
            mode: "card",
            amount: grandTotal,
            rrn: transactionRef || "",
            pay_method: "CARD",
            status: "success",
          },
        ];
        onConfirm(payments);
      }
    } else if (tenderMode === "upi") {
      if (useEdc) {
        setIsProcessingEcr(true);
        setEcrStatusMessage("Initiating Paytm UPI ECR...");
        const res = await handleCallPaytmEcrApi(
          selectedEdc,
          grandTotal,
          "UPI",
          currentInvoiceNo,
        );
        setIsProcessingEcr(false);
        setEcrStatusMessage(null);

        if (!res.success) {
          onClose();
          showDialog(
            res.error ||
              "Paytm ECR UPI Payment Failed. Transaction not saved to database.",
            "error",
            "Paytm ECR UPI Error",
          );
          return; // STOP! DO NOT SAVE TO DB!
        }

        const statusData = res.data || {};
        const rrnVal =
          statusData.retrievalReferenceNo ||
          statusData.rrn ||
          statusData.bankRrn ||
          statusData.paytmRrn ||
          statusData.pgTxnId ||
          res.merchantTxnId ||
          transactionRef;

        const payments = [
          {
            mode: "upi",
            amount: grandTotal,
            upi_vpa:
              statusData.vpa || statusData.upiVpa || transactionRef || null,
            rrn: rrnVal,
            paytm_rrn: rrnVal,
            merchant_txn_id: res.merchantTxnId,
            paytm_merchant_txn_id: res.merchantTxnId,
            paytm_mid: res.mid,
            edc_mid: res.mid,
            paytm_tid: res.tid,
            edc_tid: res.tid,
            txn_time: res.txnTime,
            paytm_response_code:
              statusData.responseCode ||
              statusData.statusCode ||
              statusData.resultInfo?.resultCode ||
              null,
            paytm_response_msg:
              statusData.message || statusData.resultInfo?.resultMsg || null,
            pay_method: statusData.paymentMode || statusData.payMethod || "UPI",
            auth_code: statusData.authCode || null,
            status: "success",
            ecr_response: statusData,
          },
        ];
        onConfirm(payments);
      } else {
        // MANUAL UPI PAYMENT (WITHOUT EDC)
        const payments = [
          {
            mode: "upi",
            amount: grandTotal,
            upi_vpa: transactionRef || null,
            rrn: transactionRef || "",
            pay_method: "UPI",
            status: "success",
          },
        ];
        onConfirm(payments);
      }
    } else if (tenderMode === "split") {
      const payments: any[] = [];
      if (calcCash > 0) payments.push({ mode: "cash", amount: calcCash });
      if (parsedGv > 0)
        payments.push({
          mode: "gv",
          amount: parsedGv,
          rrn: giftVoucher?.voucher_no,
        });

      if (parsedCard > 0) {
        if (useEdc) {
          setIsProcessingEcr(true);
          setEcrStatusMessage("Initiating Paytm Card ECR...");
          const resCard = await handleCallPaytmEcrApi(
            selectedSplitCardEdc || selectedEdc,
            parsedCard,
            "CARD",
            currentInvoiceNo,
          );
          setIsProcessingEcr(false);
          setEcrStatusMessage(null);

          if (!resCard.success) {
            onClose();
            showDialog(
              resCard.error ||
                "Paytm ECR Card Payment Failed. Transaction not saved to database.",
              "error",
              "Paytm ECR Card Error",
            );
            return; // STOP! DO NOT SAVE TO DB!
          }
          const statusDataCard = resCard.data || {};
          const rrnCardVal =
            cardRef ||
            statusDataCard.rrn ||
            statusDataCard.bankRrn ||
            statusDataCard.paytmRrn ||
            statusDataCard.pgTxnId ||
            resCard.merchantTxnId;
          const cardNo =
            statusDataCard.cardNo ||
            statusDataCard.maskedCardNo ||
            statusDataCard.cardNumber ||
            "";

          payments.push({
            mode: "card",
            amount: parsedCard,
            rrn: rrnCardVal,
            paytm_rrn: rrnCardVal,
            merchant_txn_id: resCard.merchantTxnId,
            paytm_merchant_txn_id: resCard.merchantTxnId,
            paytm_mid: resCard.mid,
            edc_mid: resCard.mid,
            paytm_tid: resCard.tid,
            edc_tid: resCard.tid,
            txn_time: resCard.txnTime,
            paytm_response_code:
              statusDataCard.responseCode ||
              statusDataCard.statusCode ||
              statusDataCard.resultInfo?.resultCode ||
              null,
            paytm_response_msg:
              statusDataCard.message ||
              statusDataCard.resultInfo?.resultMsg ||
              null,
            issuer_masked_card_no: cardNo || null,
            issuing_bank_name:
              statusDataCard.bankName || statusDataCard.issuingBank || null,
            pay_method:
              statusDataCard.paymentMode || statusDataCard.payMethod || "CARD",
            auth_code: statusDataCard.authCode || null,
            card_last4: cardNo ? cardNo.slice(-4) : null,
            status: "success",
            ecr_response: statusDataCard,
          });
        } else {
          // MANUAL CARD IN SPLIT
          payments.push({
            mode: "card",
            amount: parsedCard,
            rrn: cardRef || "",
            pay_method: "CARD",
            status: "success",
          });
        }
      }

      if (parsedUpi > 0) {
        if (useEdc) {
          setIsProcessingEcr(true);
          setEcrStatusMessage("Initiating Paytm UPI ECR...");
          const resUpi = await handleCallPaytmEcrApi(
            selectedSplitUpiEdc || selectedEdc,
            parsedUpi,
            "UPI",
            currentInvoiceNo,
          );
          setIsProcessingEcr(false);
          setEcrStatusMessage(null);

          if (!resUpi.success) {
            onClose();
            showDialog(
              resUpi.error ||
                "Paytm ECR UPI Payment Failed. Transaction not saved to database.",
              "error",
              "Paytm ECR UPI Error",
            );
            return; // STOP! DO NOT SAVE TO DB!
          }
          const statusDataUpi = resUpi.data || {};
          const rrnUpiVal =
            upiRef ||
            statusDataUpi.rrn ||
            statusDataUpi.bankRrn ||
            statusDataUpi.paytmRrn ||
            statusDataUpi.pgTxnId ||
            resUpi.merchantTxnId;

          payments.push({
            mode: "upi",
            amount: parsedUpi,
            upi_vpa:
              upiRef || statusDataUpi.vpa || statusDataUpi.upiVpa || null,
            rrn: rrnUpiVal,
            paytm_rrn: rrnUpiVal,
            merchant_txn_id: resUpi.merchantTxnId,
            paytm_merchant_txn_id: resUpi.merchantTxnId,
            paytm_mid: resUpi.mid,
            edc_mid: resUpi.mid,
            paytm_tid: resUpi.tid,
            edc_tid: resUpi.tid,
            txn_time: resUpi.txnTime,
            paytm_response_code:
              statusDataUpi.responseCode ||
              statusDataUpi.statusCode ||
              statusDataUpi.resultInfo?.resultCode ||
              null,
            paytm_response_msg:
              statusDataUpi.message ||
              statusDataUpi.resultInfo?.resultMsg ||
              null,
            pay_method:
              statusDataUpi.paymentMode || statusDataUpi.payMethod || "UPI",
            auth_code: statusDataUpi.authCode || null,
            status: "success",
            ecr_response: statusDataUpi,
          });
        } else {
          // MANUAL UPI IN SPLIT
          payments.push({
            mode: "upi",
            amount: parsedUpi,
            upi_vpa: upiRef || null,
            rrn: upiRef || "",
            pay_method: "UPI",
            status: "success",
          });
        }
      }

      if (payments.length === 0 && grandTotal > 0) {
        showDialog(
          "Please enter a payment amount.",
          "warning",
          "Validation Error",
        );
        return;
      }
      if (payments.length === 0 && grandTotal === 0) {
        payments.push({ mode: "cash", amount: 0 });
      }
      onConfirm(payments);
    } else {
      onConfirm([
        {
          mode: "cash",
          amount: grandTotal,
          status: "success",
        },
      ]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleConfirmClick();
    }
  };

  const activeStyle =
    modeStyles[tenderMode as keyof typeof modeStyles] ||
    (modeStyles.cash as any);

  const footer = (
    <div className="flex justify-end gap-3 w-full">
      <button
        onClick={onClose}
        disabled={isSavingBill || isProcessingEcr}
        className="px-5 py-2 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        disabled={isSavingBill || isProcessingEcr}
        onClick={handleConfirmClick}
        className={`px-5 py-2 rounded-xl bg-gradient-to-r text-white font-bold hover:brightness-105 transition shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${activeStyle.btn}`}
      >
        {isProcessingEcr
          ? ecrStatusMessage || "Connecting Paytm ECR..."
          : isSavingBill
            ? "Saving Bill..."
            : `Confirm ${activeStyle.label}`}
      </button>
    </div>
  );

  return (
    <>
      {isProcessingEcr && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200 select-none">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-5 relative overflow-hidden">
            {/* Top Animated Accent Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 animate-pulse" />

            {/* Animated Spinner with Mode Icon */}
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
                {tenderMode === "upi" ? (
                  <QrCode className="w-6 h-6 animate-pulse" />
                ) : (
                  <CreditCard className="w-6 h-6 animate-pulse" />
                )}
              </div>
            </div>

            {/* Title & Status Message */}
            <div className="space-y-1.5">
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Processing EDC Payment
              </h3>
              <p className="text-xs font-semibold text-blue-600 bg-blue-50/90 py-1.5 px-3.5 rounded-full inline-block border border-blue-100 font-mono shadow-2xs">
                {ecrStatusMessage || "Communicating with EDC terminal..."}
              </p>
            </div>

            {/* Transaction Details Box */}
            <div className="bg-slate-50/90 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-left text-xs">
              <div className="flex justify-between items-center text-slate-600">
                <span>Amount to Charge</span>
                <span className="text-base font-extrabold text-slate-900 font-mono">
                  ₹{Math.round(grandTotal).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span>Payment Mode</span>
                <span className="font-bold text-slate-800 uppercase">{tenderMode}</span>
              </div>
              {selectedEdc && (
                <div className="flex justify-between items-center text-slate-600 pt-1.5 border-t border-slate-200">
                  <span>Terminal (TID)</span>
                  <span className="font-mono font-bold text-blue-600">
                    {selectedEdc.tid || selectedEdc.terminal_code || "EDC Machine"}
                  </span>
                </div>
              )}
            </div>

            {/* Customer Guidance */}
            <p className="text-xs text-slate-500 font-medium">
              Please ask customer to tap card, insert chip, or scan QR code on the EDC machine screen.
            </p>

            <div className="w-full bg-slate-200/60 rounded-full h-1.5 overflow-hidden">
              <div className="bg-blue-600 h-full w-2/3 animate-pulse rounded-full" />
            </div>
          </div>
        </div>
      )}

      <BaseModal
        show={show}
        onClose={onClose}
        title="Complete Payment"
        width="740px"
        footer={footer}
      >
        <div className="grid grid-cols-12 gap-5 items-start select-none">
          {/* LEFT COLUMN: Summary & Tender Modes */}
          <div className="col-span-5 space-y-3.5 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
          {/* Total to be paid */}
          <div className="text-center bg-white p-3 rounded-xl border border-slate-200/60 shadow-2xs">
            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">
              Total to be paid
            </span>
            <div className="text-4xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              <span className="text-2xl align-middle mr-0.5">₹</span>
              {Math.round(grandTotal)}
            </div>
            {roundOff !== 0 && (
              <div className="text-[11px] text-slate-500 font-medium mt-1">
                (Round Off:{" "}
                <span
                  className={`font-bold ${roundOff > 0 ? "text-emerald-600" : "text-rose-600"}`}
                >
                  {roundOff > 0 ? "+" : ""}
                  {roundOff.toFixed(2)}
                </span>
                )
              </div>
            )}
          </div>

          {/* Payment Modes Selector List */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
              Select Payment Mode
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { id: "cash", label: "Cash", icon: Wallet },
                { id: "card", label: "Card", icon: CreditCard },
                { id: "upi", label: "UPI", icon: QrCode },
                { id: "split", label: "Split Payment", icon: Layers },
              ].map((mode) => {
                const Icon = mode.icon;
                const isSelected = tenderMode === mode.id;
                const style = modeStyles[mode.id as keyof typeof modeStyles];
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setTenderMode(mode.id)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-xs font-bold transition-all duration-200 flex items-center justify-start gap-3 cursor-pointer ${
                      isSelected
                        ? style.active
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100/70 hover:border-slate-300 hover:text-slate-800"
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg transition-colors ${
                        isSelected
                          ? "bg-white shadow-xs"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          isSelected ? style.iconClass : "text-slate-400"
                        }`}
                      />
                    </div>
                    <span className="font-extrabold text-sm">{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Mode Input & Controls */}
        <div className="col-span-7 space-y-4">
          {/* Mode Switcher Toggle for Non-Cash Payments */}
          {["card", "upi", "split"].includes(tenderMode) && (
            <div className="flex items-center justify-between bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider pl-1.5 flex items-center gap-1.5">
                <Layers size={13} className="text-slate-500" />
                Payment Options
              </span>
              <div className="flex bg-slate-200/80 p-0.5 rounded-lg text-xs font-bold gap-1">
                <button
                  type="button"
                  onClick={() => updateUseEdc(true)}
                  className={`px-3 py-1 rounded-md transition-all font-bold cursor-pointer text-xs flex items-center gap-1 ${
                    useEdc
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  ⚡ Pay via EDC
                </button>
                <button
                  type="button"
                  onClick={() => updateUseEdc(false)}
                  className={`px-3 py-1 rounded-md transition-all font-bold cursor-pointer text-xs flex items-center gap-1 ${
                    !useEdc
                      ? "bg-slate-800 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  📝 Manual (No EDC)
                </button>
              </div>
            </div>
          )}

          {/* Default Payment Mode Area (Cash, Card, UPI) */}
          {["cash", "card", "upi"].includes(tenderMode) && (
            <div
              className={`border rounded-2xl p-4 space-y-3.5 transition-colors duration-300 ${activeStyle.container}`}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                  {tenderMode === "cash"
                    ? "Amount Received"
                    : "Amount to Charge"}
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-lg">
                    ₹
                  </span>
                  <input
                    ref={inputRef}
                    type="number"
                    value={
                      tenderMode === "cash"
                        ? amountReceived
                        : grandTotal.toString()
                    }
                    disabled={tenderMode !== "cash"}
                    onChange={(e) => setAmountReceived(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className={`w-full pl-9 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xl font-extrabold text-slate-900 focus:outline-none focus:ring-2 ${activeStyle.inputFocus} disabled:bg-slate-100/80 disabled:text-slate-500 disabled:cursor-not-allowed transition-all`}
                    placeholder="0.00"
                  />
                </div>

                {tenderMode === "cash" && (
                  <div className="pt-2">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                      <span>Quick Cash Tender Notes</span>
                      <span className="text-[9px] text-slate-400 font-mono">
                        Click note to set
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {[
                        { label: "Exact", val: Math.round(grandTotal) },
                        { label: "₹100", val: 100 },
                        { label: "₹200", val: 200 },
                        { label: "₹500", val: 500 },
                        { label: "₹2000", val: 2000 },
                      ].map((chip, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAmountReceived(chip.val.toString())}
                          className="py-1.5 px-1 rounded-lg bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 font-mono font-bold text-xs border border-slate-200 hover:border-emerald-300 shadow-2xs transition-all cursor-pointer text-center"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {tenderMode !== "cash" && (
                <div className="space-y-2 pt-1">
                  {useEdc ? (
                    <>
                      <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                        Select EDC Machine
                      </label>
                      <select
                        value={selectedEdc ? selectedEdc.__unique_id : ""}
                        onChange={(e) => {
                          const found = edcList.find(
                            (item) => item.__unique_id === e.target.value,
                          );
                          if (found) setSelectedEdc(found);
                        }}
                        className={`w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 ${activeStyle.inputFocus} shadow-2xs transition-all cursor-pointer`}
                      >
                        {edcList.map((item, idx) => (
                          <option
                            key={item.__unique_id || idx}
                            value={item.__unique_id}
                          >
                            {formatEdcOption(item)}
                          </option>
                        ))}
                      </select>
                      {selectedEdc && renderEdcSummary(selectedEdc)}
                    </>
                  ) : (
                    <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs font-medium flex items-center justify-between">
                      <span className="font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        Manual Mode Active
                      </span>
                      <span className="text-[11px] text-amber-700 font-medium">EDC Bypass Enabled</span>
                    </div>
                  )}

                  <div className="pt-1">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Reference No. (Optional)
                    </label>
                    <input
                      type="text"
                      value={transactionRef || ""}
                      onChange={(e) => setTransactionRef?.(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 ${activeStyle.inputFocus} transition-all`}
                      placeholder="Enter Transaction ID / UTR / Approval Code"
                    />
                  </div>
                </div>
              )}

              {tenderMode === "cash" && (
                <div className="flex justify-between items-center pt-2.5 border-t border-slate-200">
                  <span className="font-bold text-xs uppercase tracking-wider text-slate-600">
                    Balance to Return
                  </span>
                  <span
                    className={`text-xl font-extrabold ${balance < 0 ? "text-rose-500" : "text-emerald-600"}`}
                  >
                    ₹{balance > 0 ? balance.toFixed(2) : "0.00"}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Split Mode Area */}
          {tenderMode === "split" && (
            <div className="space-y-2.5">
              {/* Card Section */}
              <div
                className={`border rounded-xl p-2.5 space-y-1.5 transition-colors ${modeStyles.card.container}`}
              >
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1">
                    <CreditCard size={13} /> Card Details {!useEdc && <span className="text-[10px] text-slate-500 font-normal">(Manual)</span>}
                  </label>
                </div>
                <div className="flex gap-2">
                  <div className="relative w-1/2">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      value={cardAmount}
                      onChange={(e) => {
                        const val = e.target.value;
                        const num = parseFloat(val);
                        const maxAllowed = Math.max(
                          0,
                          grandTotal - parsedUpi - parsedGv,
                        );
                        if (val === "" || isNaN(num)) setCardAmount(val);
                        else if (num > maxAllowed)
                          setCardAmount(
                            maxAllowed > 0 ? maxAllowed.toString() : "0",
                          );
                        else setCardAmount(val);
                      }}
                      onKeyDown={handleKeyDown}
                      className="w-full pl-6 pr-2 py-1.5 bg-white border border-blue-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="0.00"
                    />
                  </div>
                  <input
                    type="text"
                    value={cardRef}
                    onChange={(e) => setCardRef(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-1/2 px-2.5 py-1.5 bg-white border border-blue-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Ref No."
                  />
                </div>
                {useEdc && (
                  <select
                    value={
                      selectedSplitCardEdc ? selectedSplitCardEdc.__unique_id : ""
                    }
                    onChange={(e) => {
                      const found = edcList.find(
                        (item) => item.__unique_id === e.target.value,
                      );
                      if (found) setSelectedSplitCardEdc(found);
                    }}
                    className="w-full px-2 py-1 bg-white border border-blue-200 rounded-lg text-[11px] font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    {edcList.map((item, idx) => (
                      <option
                        key={item.__unique_id || idx}
                        value={item.__unique_id}
                      >
                        {formatEdcOption(item)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* UPI Section */}
              <div
                className={`border rounded-xl p-2.5 space-y-1.5 transition-colors ${modeStyles.upi.container}`}
              >
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-purple-700 uppercase tracking-wider flex items-center gap-1">
                    <QrCode size={13} /> UPI Details {!useEdc && <span className="text-[10px] text-slate-500 font-normal">(Manual)</span>}
                  </label>
                </div>
                <div className="flex gap-2">
                  <div className="relative w-1/2">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">
                      ₹
                    </span>
                    <input
                      type="number"
                      value={upiAmount}
                      onChange={(e) => {
                        const val = e.target.value;
                        const num = parseFloat(val);
                        const maxAllowed = Math.max(
                          0,
                          grandTotal - parsedCard - parsedGv,
                        );
                        if (val === "" || isNaN(num)) setUpiAmount(val);
                        else if (num > maxAllowed)
                          setUpiAmount(
                            maxAllowed > 0 ? maxAllowed.toString() : "0",
                          );
                        else setUpiAmount(val);
                      }}
                      onKeyDown={handleKeyDown}
                      className="w-full pl-6 pr-2 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500"
                      placeholder="0.00"
                    />
                  </div>
                  <input
                    type="text"
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-1/2 px-2.5 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500"
                    placeholder="Ref No."
                  />
                </div>
                {useEdc && (
                  <select
                    value={
                      selectedSplitUpiEdc ? selectedSplitUpiEdc.__unique_id : ""
                    }
                    onChange={(e) => {
                      const found = edcList.find(
                        (item) => item.__unique_id === e.target.value,
                      );
                      if (found) setSelectedSplitUpiEdc(found);
                    }}
                    className="w-full px-2 py-1 bg-white border border-purple-200 rounded-lg text-[11px] font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                  >
                    {edcList.map((item, idx) => (
                      <option
                        key={item.__unique_id || idx}
                        value={item.__unique_id}
                      >
                        {formatEdcOption(item)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Gift Voucher Section */}
              <div
                className={`border rounded-xl p-2.5 space-y-1.5 transition-colors ${modeStyles.gv.container}`}
              >
                <label className="text-[11px] font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
                  <Ticket size={13} /> Gift Voucher
                </label>
                {!giftVoucher ? (
                  <div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={gvInput}
                        onChange={(e) =>
                          setGvInput?.(e.target.value.toUpperCase())
                        }
                        onKeyDown={handleKeyDown}
                        placeholder="VOUCHER-CODE"
                        className="w-full px-2.5 py-1 bg-white border border-rose-200 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-500 uppercase"
                      />
                      <button
                        type="button"
                        onClick={onValidateGv}
                        disabled={!isGvInputValid || isValidatingGv}
                        className="h-auto px-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 disabled:text-slate-400 text-white text-[11px] font-bold rounded-lg transition-colors"
                      >
                        {isValidatingGv ? "..." : "Validate"}
                      </button>
                    </div>
                    {gvInput && !isGvInputValid && (
                      <p className="text-[10px] text-red-600 mt-0.5 px-1">
                        Invalid format. Use GV-YYYYMMDD-XXXX.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-1.5 flex justify-between items-center text-xs">
                      <div>
                        <div className="font-bold text-emerald-800">
                          {giftVoucher.voucher_no}
                        </div>
                        <div className="text-[10px] text-emerald-600 font-medium">
                          Balance: ₹
                          {Number(giftVoucher.balance || 0).toFixed(2)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setGiftVoucher?.(null);
                          setGvInput?.("");
                          setGvAmount("");
                        }}
                        className="text-xs font-bold text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-xs">
                        ₹
                      </span>
                      <input
                        type="number"
                        value={gvAmount}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = parseFloat(val);
                          const gvBal =
                            giftVoucher?.balance !== undefined
                              ? Number(giftVoucher.balance)
                              : grandTotal;
                          const maxAllowed = Math.max(
                            0,
                            Math.min(
                              gvBal,
                              grandTotal - parsedCard - parsedUpi,
                            ),
                          );
                          if (val === "" || isNaN(num)) setGvAmount(val);
                          else if (num > maxAllowed)
                            setGvAmount(
                              maxAllowed > 0 ? maxAllowed.toString() : "0",
                            );
                          else setGvAmount(val);
                        }}
                        onKeyDown={handleKeyDown}
                        className="w-full pl-6 pr-2 py-1.5 bg-white border border-rose-200 rounded-lg text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-500"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Cash Section */}
              <div
                className={`border rounded-xl p-2.5 flex justify-between items-center ${modeStyles.cash.container}`}
              >
                <label className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                  <Wallet size={13} /> Cash (Auto-Calculated)
                </label>
                <div className="text-base font-extrabold text-emerald-700 font-mono">
                  ₹ {calcCash.toFixed(2)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </BaseModal>
    </>
  );
}
