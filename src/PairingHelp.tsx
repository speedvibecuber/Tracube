import { useState } from "react";
import type { Translate } from "./Replay";
import { normalizeAddress, type PairingHelp } from "./pairing";

export function PairingPanel({
  help,
  cancel,
  t,
}: {
  help: PairingHelp;
  cancel: () => void;
  t: Translate;
}) {
  const [value, setValue] = useState("");
  const [remember, setRemember] = useState(false);
  const address = normalizeAddress(value);
  return (
    <form
      className="pairing"
      onSubmit={(e) => {
        e.preventDefault();
        if (address) help.submit(address, remember);
      }}
    >
      <h3>{help.name}</h3>
      <p role="status">
        {help.supported
          ? t(
              "Détection en cours. Tournez une face pour réveiller le cube et fermez Cube Station.",
              "Still detecting. Turn a face to wake the cube and close Cube Station.",
            )
          : t(
              "Ce navigateur ne donne pas accès aux annonces Bluetooth du cube. La détection automatique est indisponible.",
              "This browser cannot read the cube’s Bluetooth advertisements. Automatic detection is unavailable.",
            )}
      </p>
      <label>
        {t("Adresse MAC de secours", "Fallback MAC address")}
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="AA:BB:CC:DD:EE:FF"
        />
      </label>
      {value && !address && (
        <small>
          {t(
            "Entrez les 12 chiffres hexadécimaux de l’adresse du cube.",
            "Enter the 12 hexadecimal digits of the cube address.",
          )}
        </small>
      )}
      <label>
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />
        {t(
          "Mémoriser ce cube sur ce navigateur",
          "Remember this cube in this browser",
        )}
      </label>
      <div className="choices">
        <button className="primary" disabled={!address}>
          {t("Continuer", "Continue")}
        </button>
        <button type="button" onClick={cancel}>
          {t("Annuler", "Cancel")}
        </button>
      </div>
    </form>
  );
}
