
import React, { useState, useContext, useEffect } from "react";
import { ArtistallImg } from "../../Subpages/MainPage/constant";

export default function ArtistListItemSearch({
  title,
  imageUrl,
  subtitle,
  description,
  onClick,
  isFollowed,
  onFollow,
}) {

  const fullImg = imageUrl ? `${ArtistallImg}/${imageUrl}` : null;
  const [hasImage, setHasImage] = useState(!!fullImg);

  const initial = (title || "").trim().charAt(0).toUpperCase() || "A";


  const handleFollowClick = (e) => {
    e.stopPropagation(); 
    onFollow?.(!isFollowed); 
  };


  return (
    <>
     
      <div className="artist-search-card" onClick={onClick}>
    
        <div className="artist-search-left">
          {hasImage && fullImg ? (
            <img
              src={fullImg}
              alt={title}
              className="artist-search-avatar"
              onError={() => setHasImage(false)}
            />
          ) : (
            <div className="artist-search-avatar artist-search-avatar-initial">
              {initial}
            </div>
          )}
        </div>

 
        <div className="artist-search-info">
          <div className="artist-search-name">{title}</div>
          {subtitle && <div className="artist-search-meta">{subtitle}</div>}
        </div>

        {/* Follow Button */}
        {/* <button
          className={`artist-search-follow-btn ${isFollowed ? "followed" : ""}`}
          style={{
            backgroundColor: isFollowed ? "#0d6919ff" : "#3f00ff",
            color: "#fff",
            border: "none",
            padding: "6px 16px",
            borderRadius: "4px",
            fontWeight: 600,
            marginLeft: "auto",
            cursor: "pointer",
          }}
          onClick={handleFollowClick}
          >
          {isFollowed ? "Following" : "Follow"}
        </button> */}
      </div>

    
    </>
  );
}