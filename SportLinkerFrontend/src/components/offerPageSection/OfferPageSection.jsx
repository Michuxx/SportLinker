import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import OfferPageBanner from "./offerPageBanner/OfferPageBanner";
import "./offerPageSection.css";
import OfferPageContent from "./offerPageContent/OfferPageContent";
import ModalBackground from "../component-items/modal/ModalBackground";
import EditOfferModal from "../editOfferModal/EditOfferModal";
import useDateFormat from "../../hooks/useDateFormat";
import AddPeopleModal from "../addPeopleModal/AddPeopleModal";
import { toLocalDateFields } from "../../utils/dateTime";
import offerService from "../../api/offerService";
import { normalizeOfferDetails } from "../../utils/offerDetails";
import { getErrorMessage } from "../../utils/apiErrorHelper";
import useAuth from "../../hooks/useAuth";
import { useToast } from "../../context/ToastContext";
import { prepareOfferUpdate } from "../../utils/offerUpdate";
import { applyOfferJoin } from "../../utils/offerJoin";
import { normalizeOfferRequests, applyOfferRequestDecision, rollbackOfferRequestAcceptance } from "../../utils/offerRequests";
import { applyOfferExit, rollbackOfferExit } from "../../utils/offerParticipation";
import { getOfferErrorType } from "../../utils/offerError";
import OfferPageError from "./offerPageError/OfferPageError";

const participationMessages = {
  delete: { success: "Uczestnik został usunięty z oferty.", error: "Nie udało się usunąć uczestnika." },
  leave: { success: "Opuszczono ofertę.", error: "Nie udało się opuścić oferty." },
  cancel: { success: "Prośba o dołączenie została anulowana.", error: "Nie udało się anulować prośby." },
};

const OfferPageSection = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const updateControllerRef = useRef(null);
  const joinControllerRef = useRef(null);
  const requestActionControllerRef = useRef(null);
  const participationControllerRef = useRef(null);
  const [participationAction, setParticipationAction] = useState(null);
  const [requestAction, setRequestAction] = useState(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddPeopleModalOpen, setIsAddPeopleModalOpen] = useState(false);
  const [offerData, setOfferData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [isRequestsLoading, setIsRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState(null);
  const [requestsReloadCount, setRequestsReloadCount] = useState(0);

  useEffect(() => {
    if (!isAddPeopleModalOpen) return;
    const controller = new AbortController();

    const fetchRequests = async () => {
      try {
        const data = await offerService.getOfferRequests(id, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          const requests = normalizeOfferRequests(data);
          setOfferData((prev) => String(prev?.id) === String(id)
            ? { ...prev, requests }
            : prev);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          const message = getErrorMessage(err, "Nie udało się pobrać próśb o dołączenie.");
          setRequestsError(message);
          showToast({ severity: "error", summary: "Błąd", detail: message });
        }
      } finally {
        if (!controller.signal.aborted) setIsRequestsLoading(false);
      }
    };

    fetchRequests();
    return () => controller.abort();
  }, [id, isAddPeopleModalOpen, requestsReloadCount, showToast]);

  const handleOpenRequestsModal = () => {
    if (participationControllerRef.current) return;
    setIsRequestsLoading(true);
    setRequestsError(null);
    setIsAddPeopleModalOpen(true);
  };

  const retryRequests = () => {
    setIsRequestsLoading(true);
    setRequestsError(null);
    setRequestsReloadCount((count) => count + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    setIsEditModalOpen(false);
    setIsAddPeopleModalOpen(false);
    setIsSaving(false);
    setIsJoining(false);
    setRequestAction(null);
    setParticipationAction(null);

    const fetchOffer = async () => {
      try {
        const data = await offerService.getOfferDetails(id, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setOfferData(normalizeOfferDetails(data));
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setOfferData(null);
          setError(getOfferErrorType(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadedId(id);
          setIsLoading(false);
        }
      }
    };

    fetchOffer();
    return () => {
      controller.abort();
      updateControllerRef.current?.abort();
      joinControllerRef.current?.abort();
      requestActionControllerRef.current?.abort();
      participationControllerRef.current?.abort();
    };
  }, [id, user?.id, reloadCount]);

  const currentPeople = offerData?.members.length ?? 0;
  const openSlots = Math.max(0, (offerData?.maxPeople ?? 0) - currentPeople);
  const formattedDate = useDateFormat(offerData?.date);
  const isMember = Boolean(
    user?.id && offerData?.members.some((member) => String(member.id) === String(user.id)),
  );
  const isAuthor = Boolean(
    user?.id && String(offerData?.authorId) === String(user.id),
  );
  const isOfferBusy = isSaving || isJoining || Boolean(requestAction) || Boolean(participationAction);

  const [errors, setErrors] = useState({
    title: "",
    description: "",
    location: "",
    date: "",
    time: "",
    maxPeople: "",
  });

  const [editData, setEditData] = useState({
    title: "",
    description: "",
    location: "",
    date: "",
    time: "",
    maxPeople: "",
    level: "",
    mode: "",
    availability: "",
  });

  const handleOpenEditModal = () => {
    if (isOfferBusy) return;
    setEditData({
      title: offerData.title,
      description: offerData.description,
      location: offerData.location,
      locationQuery: `${offerData.location.displayLabel}`,
      ...toLocalDateFields(offerData.date),
      maxPeople: offerData.maxPeople,
      level: offerData.level,
      mode: offerData.mode,
      availability: offerData.availability,
    });
    setErrors({
      title: "",
      description: "",
      locationQuery: "",
      date: "",
      time: "",
      maxPeople: "",
      availability: "",
    });
    setIsEditModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const handleChangeSearchQuery = (e) => {
    setEditData((prev) => ({
      ...prev,
      locationQuery: e,
      location: null,
    }));
    setErrors((prev) => ({
      ...prev,
      locationQuery: "",
    }));
  };

  const handleChangeLocation = (newLocation) => {
    setEditData((prev) => ({ ...prev, location: newLocation }));
    setErrors((prev) => ({
      ...prev,
      locationQuery: "",
    }));
  };

  const handleSubmit = async () => {
    if (isSaving || updateControllerRef.current || isJoining || requestActionControllerRef.current || participationControllerRef.current) return;
    const newErrors = {};
    let isValid = true;

    const now = new Date();
    const { date: todaysDate, time: currentTime } = toLocalDateFields(now);

    // --- 1. TYTUŁ ---
    if (!editData.title.trim()) {
      newErrors.title = "Tytuł nie może być pusty";
      isValid = false;
    } else if (editData.title.length > 50) {
      newErrors.title = "Tytuł nie może mieć więcej niż 50 znaków";
      isValid = false;
    }

    // --- 2. OPIS ---
    if (!editData.description.trim()) {
      newErrors.description = "Opis nie może być pusty";
      isValid = false;
    } else if (editData.description.length > 180) {
      newErrors.description = "Opis nie może mieć więcej niż 180 znaków";
      isValid = false;
    }

    // --- 3. LOCATION ---
    if (!editData.locationQuery.trim() || editData.location === null) {
      newErrors.locationQuery =
        "Lokalizacja nie może być pusta. Wybierz ją z listy";
      isValid = false;
    }

    // --- 4. DATA ---
    if (!editData.date) {
      newErrors.date = "Data nie może być pusta";
      isValid = false;
    } else if (editData.date < todaysDate) {
      newErrors.date = "Data nie może być wcześniejsza niż dziś";
      isValid = false;
    }

    // --- 5. GODZINA ---
    if (!editData.time) {
      newErrors.time = "Godzina spotkania nie może być pusta";
      isValid = false;
    } else if (editData.date === todaysDate && editData.time < currentTime) {
      newErrors.time = "Godzina spotkania nie może być wcześniejsza niż teraz";
      isValid = false;
    }

    // --- 6. GRACZE ---
    const playersAmount = Number(editData.maxPeople);
    if (!Number.isInteger(playersAmount)) {
      newErrors.maxPeople = "Nieprawidłowa ilość graczy";
      isValid = false;
    } else if (playersAmount < 2) {
      newErrors.maxPeople = "Musi być co najmniej 2 graczy";
      isValid = false;
    } else if (playersAmount < currentPeople) {
      newErrors.maxPeople = "Jest obecnie za dużo graczy";
      isValid = false;
    } else if (playersAmount > 100) {
      newErrors.maxPeople = "Może być maksymalnie 100 graczy";
      isValid = false;
    }

    // --- 7. DOSTEPNOSC ---
    if (playersAmount <= currentPeople && editData.availability === "Available") {
      newErrors.availability = "Oferta ma już komplet graczy";
      isValid = false;
    }

    setErrors(newErrors);

    if (!isValid) {
      showToast({
        severity: "error",
        summary: "Błąd",
        detail: "Popraw błędy w formularzu oferty.",
      });
      return;
    }

    const controller = new AbortController();
    updateControllerRef.current = controller;
    setIsSaving(true);
    try {
      const { payload, changes } = prepareOfferUpdate(offerData.id, editData);
      await offerService.updateOffer(payload, { signal: controller.signal });
      if (controller.signal.aborted) return;

      setOfferData((prev) =>
        prev?.id === payload.offerId ? { ...prev, ...changes } : prev,
      );
      setIsEditModalOpen(false);
      showToast({
        severity: "success",
        summary: "Sukces",
        detail: "Oferta została zaktualizowana.",
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        showToast({
          severity: "error",
          summary: "Błąd",
          detail: getErrorMessage(err, "Nie udało się zaktualizować oferty."),
        });
      }
    } finally {
      if (updateControllerRef.current === controller) {
        updateControllerRef.current = null;
      }
      if (!controller.signal.aborted) setIsSaving(false);
    }
  };

  const joinOffer = async () => {
    if (isJoining || joinControllerRef.current || isSaving || isMember || isAuthor || participationControllerRef.current || requestActionControllerRef.current) return;
    if (!user?.id) {
      showToast({
        severity: "error",
        summary: "Wymagane logowanie",
        detail: "Zaloguj się, aby dołączyć do oferty.",
      });
      return;
    }

    const controller = new AbortController();
    joinControllerRef.current = controller;
    setIsJoining(true);
    const offerId = offerData.id;
    const isPrivate = offerData.mode === "private";
    try {
      await offerService.joinOffer(offerId, { signal: controller.signal });
      if (controller.signal.aborted) return;

      const joinDate = new Date().toISOString();
      setOfferData((prev) => prev?.id === offerId
        ? applyOfferJoin(prev, user, joinDate)
        : prev);
      showToast({
        severity: "success",
        summary: "Sukces",
        detail: isPrivate ? "Prośba o dołączenie została wysłana." : "Dołączono do oferty.",
      });

    } catch (err) {
      if (!controller.signal.aborted) {
        showToast({
          severity: "error",
          summary: "Błąd",
          detail: getErrorMessage(err, isPrivate
            ? "Nie udało się wysłać prośby o dołączenie."
            : "Nie udało się dołączyć do oferty."),
        });
      }
    } finally {
      if (joinControllerRef.current === controller) joinControllerRef.current = null;
      if (!controller.signal.aborted) setIsJoining(false);
    }
  };

  const changeParticipation = async (action, targetUserId = user?.id) => {
    if (!offerData || !user?.id || participationControllerRef.current
      || updateControllerRef.current || joinControllerRef.current || requestActionControllerRef.current) return;
    if (action === "delete" && (!isAuthor || String(targetUserId) === String(offerData.authorId))) return;
    if (action === "leave" && !isMember) return;
    if (action === "cancel" && !["pending", "rejected"].includes(offerData.status)) return;

    const controller = new AbortController();
    participationControllerRef.current = controller;
    setParticipationAction({ action, userId: targetUserId });
    const previousOffer = offerData;
    const offerId = offerData.id;
    const authorLeaving = action === "leave" && isAuthor;
    const deletingRejection = action === "cancel" && previousOffer.status === "rejected";
    setOfferData((prev) => prev?.id === offerId ? applyOfferExit(prev, targetUserId, action) : prev);

    try {
      if (action === "delete") {
        await offerService.deleteParticipant(offerId, targetUserId, { signal: controller.signal });
      } else if (action === "leave") {
        await offerService.leaveOffer(offerId, { signal: controller.signal });
      } else if (deletingRejection) {
        await offerService.deleteRejectedRequest(offerId, { signal: controller.signal });
      } else {
        await offerService.cancelOfferRequest(offerId, { signal: controller.signal });
      }
      if (controller.signal.aborted) return;
      showToast({ severity: "success", summary: "Sukces", detail: deletingRejection ? "Odrzucona prośba została usunięta." : participationMessages[action].success });
      if (authorLeaving) navigate("/", { replace: true });
    } catch (err) {
      if (!controller.signal.aborted) {
        setOfferData((prev) => prev?.id === offerId
          ? rollbackOfferExit(prev, previousOffer, targetUserId, action)
          : prev);
        showToast({
          severity: "error",
          summary: "Błąd",
          detail: getErrorMessage(err, deletingRejection ? "Nie udało się usunąć odrzuconej prośby." : participationMessages[action].error),
        });
      }
    } finally {
      if (participationControllerRef.current === controller) participationControllerRef.current = null;
      if (!controller.signal.aborted) setParticipationAction(null);
    }
  };

  const kickPlayer = (memberId) => changeParticipation("delete", memberId);
  const leaveOffer = () => changeParticipation("leave");
  const cancelOfferRequest = () => changeParticipation("cancel");

  const resolvePlayerRequest = async (request, action) => {
    if (!request || requestActionControllerRef.current || participationControllerRef.current || isRequestsLoading || isSaving) return;
    if (action === "accept" && openSlots === 0) {
      showToast({ severity: "error", summary: "Brak miejsc", detail: "Oferta ma już komplet graczy." });
      return;
    }

    const controller = new AbortController();
    requestActionControllerRef.current = controller;
    setRequestAction({ userId: request.id, action });
    const offerId = offerData.id;
    const previousOffer = offerData;
    const joinDate = new Date().toISOString();
    if (action === "accept") {
      setOfferData((prev) => prev?.id === offerId
        ? applyOfferRequestDecision(prev, request, action, joinDate)
        : prev);
    }
    try {
      if (action === "accept") {
        await offerService.acceptOfferRequest(offerId, request.id, { signal: controller.signal });
      } else {
        await offerService.rejectOfferRequest(offerId, request.id, { signal: controller.signal });
      }
      if (controller.signal.aborted) return;

      if (action === "reject") {
        setOfferData((prev) => prev?.id === offerId
          ? applyOfferRequestDecision(prev, request, action, joinDate)
          : prev);
      }
      showToast({
        severity: "success",
        summary: "Sukces",
        detail: action === "accept" ? "Prośba o dołączenie została zaakceptowana." : "Prośba o dołączenie została odrzucona.",
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        if (action === "accept") {
          setOfferData((prev) => prev?.id === offerId
            ? rollbackOfferRequestAcceptance(prev, previousOffer, request)
            : prev);
        }
        showToast({
          severity: "error",
          summary: "Błąd",
          detail: getErrorMessage(err, action === "accept"
            ? "Nie udało się zaakceptować prośby."
            : "Nie udało się odrzucić prośby."),
        });
      }
    } finally {
      if (requestActionControllerRef.current === controller) requestActionControllerRef.current = null;
      if (!controller.signal.aborted) setRequestAction(null);
    }
  };

  const rejectPlayerRequest = (playerId) => resolvePlayerRequest(
    offerData.requests.find((request) => String(request.id) === String(playerId)), "reject",
  );
  const acceptPlayerRequest = (request) => resolvePlayerRequest(request, "accept");

  if (isLoading || loadedId !== id) {
    return (
      <div className="offer-page-section-container offer-page-state" role="status">
        Ładowanie oferty...
      </div>
    );
  }

  if (error || !offerData) {
    return (
      <OfferPageError
        type={error || "notFound"}
        onRetry={() => setReloadCount((count) => count + 1)}
      />
    );
  }

  return (
    <div className="offer-page-section-container">
      <OfferPageBanner
        offerData={offerData}
        currentPeople={currentPeople}
        formattedDate={formattedDate}
        leaveOffer={leaveOffer}
        cancelOfferRequest={cancelOfferRequest}
        isBusy={isOfferBusy}
        joinOffer={joinOffer}
        isJoining={isJoining}
        isSaving={isSaving}
        isMember={isMember}
        isAuthor={isAuthor}
      />
      <OfferPageContent
        conversationId={isMember ? offerData.conversationId : null}
        offerData={offerData}
        openSlots={openSlots}
        openEditModal={handleOpenEditModal}
        openAddPeopleModal={handleOpenRequestsModal}
        kickPlayer={kickPlayer}
        isAuthor={isAuthor}
        isBusy={isOfferBusy}
      />
      {isEditModalOpen && (
        <ModalBackground closeModal={() => !isSaving && setIsEditModalOpen(false)}>
          <EditOfferModal
            offerData={editData}
            errors={errors}
            handleChange={handleChange}
            handleSubmit={handleSubmit}
            isSaving={isSaving}
            handleChangeLocation={handleChangeLocation}
            handleChangeSearchQuery={handleChangeSearchQuery}
          />
        </ModalBackground>
      )}
      {isAddPeopleModalOpen && (
        <ModalBackground closeModal={() => !requestAction && setIsAddPeopleModalOpen(false)}>
          <AddPeopleModal
            requests={offerData.requests}
            isLoading={isRequestsLoading}
            error={requestsError}
            retryRequests={retryRequests}
            requestAction={requestAction}
            isSaving={isSaving}
            openSlots={openSlots}
            rejectPlayerRequest={rejectPlayerRequest}
            acceptPlayerRequest={acceptPlayerRequest}
          />
        </ModalBackground>
      )}
    </div>
  );
};

export default OfferPageSection;
