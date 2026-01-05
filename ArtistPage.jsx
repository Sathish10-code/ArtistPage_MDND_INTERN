import React from "react"
import "./ArtistPage.css"
import Header from "../../Layout/Header"
import ArtistSearchPage from "./ArtistSearchPage"
import { useNavigate } from "react-router-dom"


const ArtistPage = ()=>{

    const navigate = useNavigate();
    const handleSearch = (q,filters)=>{
        console.log("Do Search",q,filters);
        navigate(`/GlobalSearch?searchWord=${q}`,{
        state:{searchtext:q,filters}
    });
    };
    
    return(
        <>
        <ArtistSearchPage onSearch={handleSearch} />
        </>
    )
   
}


export default ArtistPage;