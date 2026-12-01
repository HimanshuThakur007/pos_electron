import { useState, useEffect, useContext } from "react";
import toast, { Toaster } from "react-hot-toast";
import { RefreshCw } from "lucide-react";
import GstValidationModal from "../../components/b2b/GstValidationModal";
import StartDayModal from "../../components/modals/StartDayModal";
import EndDayModal from "../../components/modals/EndDayModal";
import MainMenuHeader from "./MainMenuHeader";
import MainMenuSyncStatus from "./MainMenuSyncStatus";
import MainMenuGrid from "./MainMenuGrid";
import MainMenuFooter from "./MainMenuFooter";
import { useMainMenuLogic } from "../../hooks/useMainMenuLogic";
import { HeaderPropsContext } from "../../core/context/HeaderContext";
import { OtpModal } from "../../components/modals/OtpModal";

interface MainMenuProps {
  onLogout: () => void;
}

export default function MainMenu({ onLogout: onLogoutProp }: MainMenuProps) {
  const {
    firstButtonRef,
    buttonRefs,
    showGstModal,
    showStartDayModal,
    showEndDayModal,
    activeSession,
    pendingTxCount,
    previousClosing,
    previousDifference,
    branchName,
    branchCode,
    terminalCode,
    // finYear,
    fyCode,
    userId,
    userName,
    userRole,
    forceEndDay,
    syncStatus,
    masterSyncLabel,
    isSyncActive,
    isServerOnline,
    isNetworkOnline,
    setShowStartDayModal,
    setShowEndDayModal,
    handleLogoutClick,
    handleStartDay,
    handleEndDay,
    handleGstModalClose,
    handleGstModalSuccess,
    handleMenuClick,
  } = useMainMenuLogic(onLogoutProp);

  const headerContext = useContext(HeaderPropsContext);

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingPath, setPendingPath] = useState<any>(null);
  const [otp, setOtp] = useState("");
  const [isOtpVerified, setIsOtpVerified] = useState(false);

  useEffect(() => {
    const checkOtp = async () => {
      try {
        const storedBranchCode = localStorage.getItem("branch_code");
        const storedUserId = localStorage.getItem("user_id");
        if (window.posApi && (window.posApi as any).checkOfflineOtpUsed) {
          const res = await (window.posApi as any).checkOfflineOtpUsed({
            branchCode: storedBranchCode,
            userId: storedUserId,
          });
          if (res.success && res.isUsed) {
            setIsOtpVerified(true);
          }
        }
      } catch (err) {
        console.error("Failed to check offline OTP usage", err);
      }
    };
    checkOtp();
  }, []);

  const handleInterceptMenuClick = (action: any) => {
    if (isSyncActive) {
      toast.error(
        "Sync in progress. Please wait until synchronization completes.",
      );
      return;
    }

    const isOffline =
      !navigator.onLine ||
      isNetworkOnline === false ||
      isServerOnline === false;

    // Safely stringify action in case it is passed as an object or a plain ID
    const actionStr =
      typeof action === "object"
        ? JSON.stringify(action).toLowerCase()
        : String(action).toLowerCase();

    // Check if the clicked tile goes to POS or B2B Billing
    const requiresOtp =
      actionStr.includes("pos") ||
      actionStr.includes("b2b") ||
      actionStr.includes("sale") ||
      actionStr.includes("billing") ||
      String(action) === "1" ||
      String(action) === "2";

    if (requiresOtp && isOffline && !isOtpVerified) {
      setPendingPath(action);
      setShowOtpModal(true);
    } else {
      handleMenuClick(action);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) {
      toast.error("Please enter a valid 6-digit OTP");
      return;
    }

    const toastId = toast.loading("Verifying OTP...");
    try {
      const storedBranchCode = localStorage.getItem("branch_code");
      const storedUserId = localStorage.getItem("user_id");

      if (window.posApi && (window.posApi as any).verifyOfflineOtp) {
        const res = await (window.posApi as any).verifyOfflineOtp({
          branchCode: storedBranchCode,
          userId: storedUserId,
          otpValue: otp,
        });

        if (res.success) {
          toast.success("OTP Verified successfully", { id: toastId });
          setIsOtpVerified(true);
          setShowOtpModal(false);
          setOtp("");
          if (pendingPath) {
            handleMenuClick(pendingPath);
            setPendingPath(null);
          }
        } else {
          toast.error(res.error || "Invalid or expired offline OTP.", {
            id: toastId,
          });
        }
      } else {
        toast.error("Offline OTP verification not available.", { id: toastId });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to verify OTP", { id: toastId });
    }
  };

  const setHeaderProps = headerContext?.setHeaderProps;
  useEffect(() => {
    if (setHeaderProps) {
      setHeaderProps({
        onEndDayClick: () => {
          if (!activeSession) {
            toast.error("No active session. Please start the day first.");
            return;
          }
          setShowEndDayModal(true);
        },
      });
    }
    return () => {
      setHeaderProps?.({});
    };
  }, [setHeaderProps, activeSession]);

  return (
    <div className="h-full bg-slate-50 flex flex-col justify-between overflow-hidden font-sans select-none text-slate-900">
      <Toaster position="top-center" reverseOrder={false} />

      {/* Full-Screen Syncing Overlay / Loader */}
      {isSyncActive && (
        <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-slate-900/85 backdrop-blur-md select-none p-4">
          <div className="bg-white px-8 py-7 rounded-3xl shadow-2xl flex flex-col items-center gap-5 max-w-md w-full border border-slate-100 text-center animate-in fade-in zoom-in duration-200">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
              <div className="absolute w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
              </div>
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900 mb-1.5">
                {masterSyncLabel || "Syncing in Progress"}
              </h3>
              <p className="text-xs font-medium text-slate-500 leading-relaxed px-2">
                Please wait while stock, offline transactions and data are being synchronized with the server...
              </p>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div className="bg-blue-600 h-full w-full animate-pulse"></div>
            </div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Modules locked until sync completes
            </span>
          </div>
        </div>
      )}

      <MainMenuHeader
        branchName={branchName}
        branchCode={branchCode}
        userName={userName}
        userRole={userRole}
        activeSession={activeSession}
        onStartDayClick={() => setShowStartDayModal(true)}
        onEndDayClick={() => setShowEndDayModal(true)}
        onLogout={handleLogoutClick}
        isServerOnline={isServerOnline}
        isNetworkOnline={isNetworkOnline}
      />

      {/* Offline/Server Down Running Bar */}
      {!isServerOnline && (
        <div
          className={`w-full py-1 text-[11px] sm:text-xs font-bold tracking-widest uppercase shrink-0 z-40 shadow-sm flex items-center justify-center text-center px-4 text-white ${
            isNetworkOnline ? "bg-amber-600" : "bg-rose-600"
          }`}
        >
          <div>
            {isNetworkOnline
              ? "⚠️ SERVER UNREACHABLE. OFFLINE BILLING MODE IS ACTIVE. ALL TRANSACTIONS WILL BE SAVED LOCALLY AND SYNCED AUTOMATICALLY WHEN SERVER IS RESTORED. ⚠️"
              : "⚠️ SYSTEM IS CURRENTLY OFFLINE. OFFLINE BILLING MODE IS ACTIVE. ALL TRANSACTIONS WILL BE SAVED LOCALLY AND SYNCED AUTOMATICALLY WHEN INTERNET IS RESTORED. ⚠️"}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-evenly w-full max-w-6xl 2xl:max-w-[1500px] mx-auto px-4 sm:px-6 py-2 sm:py-3 z-10 font-sans">
        <div className="text-center mb-2 sm:mb-3 shrink-0">
          <h2 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-900 mb-0.5 tracking-tight">
            Terminal Operations
          </h2>
          <p className="text-slate-500 text-[11px] sm:text-xs md:text-sm font-medium max-w-2xl mx-auto">
            Select a module below or press the keyboard shortcut key to proceed with terminal tasks.
          </p>
        </div>

        <MainMenuSyncStatus
          pendingTxCount={pendingTxCount}
          syncStatus={syncStatus}
        />

        <MainMenuGrid
          onItemClick={handleInterceptMenuClick}
          buttonRefs={buttonRefs}
          firstButtonRef={firstButtonRef}
        />
      </main>

      <MainMenuFooter />

      <GstValidationModal
        show={showGstModal}
        onClose={handleGstModalClose}
        onSuccess={handleGstModalSuccess}
      />
      <StartDayModal
        isOpen={showStartDayModal}
        userDetails={{
          userName,
          branchName,
          branchCode,
          terminalCode,
        }}
        onStartDay={handleStartDay}
        previousDayClosing={previousClosing}
        previousDayDifference={previousDifference}
      />
      <EndDayModal
        isOpen={showEndDayModal}
        userDetails={{
          userName,
          branchName,
          branchCode,
          terminalCode,
          userId,
          fyCode,
        }}
        activeSession={activeSession}
        pendingTxCount={pendingTxCount}
        onEndDay={handleEndDay}
        onClose={() => !forceEndDay && setShowEndDayModal(false)}
        forceEndDay={forceEndDay}
      />
      {showOtpModal && (
        <OtpModal
          otp={otp}
          setOtp={setOtp}
          onVerify={handleVerifyOtp}
          onClose={() => {
            setShowOtpModal(false);
            setPendingPath(null);
            setOtp("");
          }}
        />
      )}
      {/* <GlobalAlert /> */}
    </div>
  );
}

