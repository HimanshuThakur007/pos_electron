import type { PaytmEcrResult } from "./paymentModalTypes";

export const callPaytmEcrApi = async (
  post: <T>(
    url: string,
    body: any,
  ) => Promise<{ data?: T; error?: any; status?: number }>,
  edcItem: any,
  amount: number,
  mode: "CARD" | "UPI",
  invNo: string,
  setEcrStatusMessage?: (msg: string | null) => void,
): Promise<PaytmEcrResult> => {
  try {
    const mid = edcItem?.mid;
    const tid = edcItem?.tid;

    if (!mid || !tid) {
      return {
        success: false,
        error: "Selected EDC machine missing MID or TID configuration.",
      };
    }

    const modeChar = mode === "UPI" ? "Q" : "C";
    const timeStamp = Date.now().toString();
    const merchantTxnId = `${invNo}${modeChar}${timeStamp}`;

    const now = new Date();
    const YYYY = now.getFullYear();
    const MM = String(now.getMonth() + 1).padStart(2, "0");
    const DD = String(now.getDate()).padStart(2, "0");
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const ss = String(now.getSeconds()).padStart(2, "0");
    const txnTime = `${YYYY}-${MM}-${DD} ${hh}:${mm}:${ss}`;

    // Paytm ECR expects amount in paisa (cents) as string e.g. 10 Rs = "1000"
    const paisaAmount = Math.round(amount * 100).toString();

    const requestPayload = {
      paytmMid: mid,
      paytmTid: tid,
      transactionDateTime: txnTime,
      merchantTransactionId: merchantTxnId,
      merchantReferenceNo: invNo,
      transactionAmount: paisaAmount,
      paymentMode: mode === "UPI" ? "QR" : "CARD",
      merchantExtendedInfo: mode === "UPI" ? "QR|True" : "CARD|True",
    };

    console.log(
      "🚀 [PAYTM ECR] Step 1: Hitting /paytm-ecr/request API with payload:",
      requestPayload,
    );

    setEcrStatusMessage?.(`Sending ${mode} request to Paytm ECR...`);

    const reqRes = await post<any>("/paytm-ecr/request", requestPayload);

    console.log("==================================================");
    console.log(
      "📥 [PAYTM ECR] Step 1 /paytm-ecr/request FULL RESPONSE:",
      reqRes,
    );
    console.log(
      "📥 [PAYTM ECR] Step 1 Response Data (reqRes.data):",
      reqRes.data,
    );
    console.log("==================================================");

    if (reqRes.error) {
      const reqData = reqRes.data || {};
      const detailMsg =
        reqData.message ||
        reqData.error ||
        (typeof reqData.errors === "string"
          ? reqData.errors
          : reqData.errors
            ? JSON.stringify(reqData.errors)
            : "") ||
        reqRes.error;
      console.error("❌ Paytm ECR Request API Returned Error:", {
        status: reqRes.status,
        error: reqRes.error,
        reqData,
      });
      return { success: false, error: detailMsg };
    }

    const reqData = reqRes.data || {};
    const isRequestOk =
      reqData.status === "SUCCESS" ||
      reqData.statusCode === "SUCCESS" ||
      reqData.success === true ||
      reqData.responseCode === "01" ||
      reqData.status === "01" ||
      reqData.resultInfo?.resultStatus === "S";

    if (!isRequestOk) {
      const errorMsg =
        reqData.message ||
        reqData.resultInfo?.resultMsg ||
        reqData.error ||
        "Paytm ECR request was not successful";
      console.warn(
        "⚠️ Request API was not successful. Aborting, data will NOT be saved.",
        reqData,
      );
      return { success: false, error: errorMsg };
    }

    console.log(
      "✅ Request API returned success. NOTE: Data will NOT be saved yet! Proceeding to check /paytm-ecr/status...",
    );

    // -------------------------------------------------------------------
    // Step 2: Poll /paytm-ecr/status API (Up to 30 attempts, 2.5s interval)
    // Payload MUST use the exact same transactionDateTime as request API
    // -------------------------------------------------------------------
    const statusPayload = {
      paytmMid: mid,
      paytmTid: tid,
      merchantTransactionId: merchantTxnId,
      transactionDateTime: txnTime, // ✅ EXACT SAME TIME passed to request API
    };

    const maxAttempts = 30;
    const pollIntervalMs = 2500;
    let lastErrorMsg = "";

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      setEcrStatusMessage?.(
        `Waiting for customer payment on EDC... (${attempt}/${maxAttempts})`,
      );

      // Wait 2.5s before/between status checks so customer has time to tap/scan on EDC
      await new Promise((res) => setTimeout(res, pollIntervalMs));

      console.log(
        `🚀 [PAYTM ECR] Step 2 (Attempt ${attempt}/${maxAttempts}): Hitting /paytm-ecr/status API...`,
      );

      const statusRes = await post<any>("/paytm-ecr/status", statusPayload);

      console.log("==================================================");
      console.log(
        `📥 [PAYTM ECR Status ${attempt}/${maxAttempts}] Response Data:`,
        statusRes.data,
      );
      console.log("==================================================");

      const rawResData = statusRes.data || {};
      const statusBody =
        rawResData.data?.body ||
        rawResData.body ||
        rawResData.data ||
        rawResData;
      const resultInfo =
        statusBody.resultInfo ||
        rawResData.data?.resultInfo ||
        rawResData.resultInfo ||
        {};

      const resultStatus = String(
        resultInfo.resultStatus ||
          statusBody.resultStatus ||
          statusBody.status ||
          "",
      )
        .trim()
        .toUpperCase();

      console.log(
        `🔍 [PAYTM ECR Status Check ${attempt}/${maxAttempts}] resultStatus:`,
        resultStatus,
      );

      const isStatusAcceptedSuccess =
        resultStatus === "ACCEPTED_SUCCESS" ||
        resultStatus === "SUCCESS" ||
        resultInfo.resultCode === "01" ||
        resultInfo.resultStatus === "S";

      if (isStatusAcceptedSuccess) {
        console.log(
          `🎉 Paytm ECR Status is ACCEPTED_SUCCESS on attempt ${attempt}! Saving data to local DB.`,
        );
        return {
          success: true,
          data: statusBody,
          merchantTxnId,
          txnTime,
          mid,
          tid,
        };
      }

      const isStatusFailed =
        resultStatus === "FAILURE" ||
        resultStatus === "FAILED" ||
        resultStatus === "DECLINED" ||
        resultStatus === "ABORTED" ||
        resultStatus === "CANCELLED" ||
        resultInfo.resultStatus === "F";

      lastErrorMsg =
        resultInfo.resultMsg ||
        statusBody.message ||
        statusBody.error ||
        `Paytm ECR transaction status was "${resultStatus || "PENDING"}"`;

      if (isStatusFailed) {
        console.warn(
          `⛔ Paytm ECR Status returned explicit failure ("${resultStatus}"). Aborting polling:`,
          statusBody,
        );
        return { success: false, error: lastErrorMsg };
      }

      // If status is PENDING / TXN_PENDING, loop continues automatically for next attempt!
    }

    return {
      success: false,
      error:
        lastErrorMsg ||
        "Paytm ECR payment status check timed out after 75 seconds. Please verify on EDC machine.",
    };
  } catch (err: any) {
    console.error("❌ Paytm ECR API Call Error:", err);
    return {
      success: false,
      error: err.message || "Network/Server connection failed",
    };
  }
};
