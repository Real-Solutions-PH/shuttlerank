import { useState } from "react";
export function VenueImage({
  name,
  photo,
  wide = false,
}: {
  name: string;
  photo?: string;
  wide?: boolean;
}) {
  const [failed, setFailed] = useState("");
  return (
    <figure className={wide ? "venueArt wide" : "venueArt"}>
      {photo && failed !== photo ? (
        <img src={photo} alt={name} onError={() => setFailed(photo)} />
      ) : (
        <>
          <img src="/arena.svg" alt="Illustration of a badminton court" />
          <img className="venueMark" src="/mark.svg" alt="" />
        </>
      )}
    </figure>
  );
}
