import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import userService from "../../../api/userService";
import useAuth from "../../../hooks/useAuth";
import { useToast } from "../../../context/ToastContext";
import { getErrorMessage } from "../../../utils/apiErrorHelper";

const confirmation = "Na pewno";

export default function DeleteAccountDialog({ onClose }) {
  const dialog = useRef(null);
  const pending = useRef(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (text !== confirmation || pending.current) return;

    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const deleted = await userService.deleteAccount();
      if (deleted !== true) {
        setError("Serwer nie potwierdził usunięcia konta.");
        return;
      }
      logout();
      navigate("/", { replace: true });
      showToast({ severity: "success", summary: "Konto zostało usunięte." });
    } catch (err) {
      setError(getErrorMessage(err, "Nie udało się usunąć konta."));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog className="delete-account-dialog" ref={dialog} aria-labelledby="delete-account-title"
      onCancel={event => { event.preventDefault(); if (!pending.current) onClose(); }}>
      <form onSubmit={submit}>
        <h2 id="delete-account-title">Usunąć konto?</h2>
        <label htmlFor="delete-account-confirmation">
          Aby trwale usunąć konto, wpisz <strong>{confirmation}</strong>.
        </label>
        <input id="delete-account-confirmation" value={text} autoComplete="off" disabled={busy}
          onChange={event => setText(event.target.value)} />
        {error && <p role="alert">{error}</p>}
        <div className="delete-account-actions">
          <button type="button" className="classicGreyButton" disabled={busy} onClick={onClose}>Anuluj</button>
          <button type="submit" className="classicRedButton" disabled={text !== confirmation || busy}>
            {busy ? "Usuwanie…" : "Usuń konto"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
