//import React from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { useState, useEffect } from "react";
import { BASEPATH } from "../../../config/config";
import { GET_CALENDAR,GET_USERPROFILE } from "../../../Api/api";
//import Scheduler, { Resource, View } from "devextreme-react/scheduler";
import NoDataFound from "../../../global/NoDataFound";
import { customEncrypt } from "../../../utils/encryptAndDecrypt";
//import { useNavigate } from "react-router-dom";
import { gridWidthConif } from "../../../utils/commonUtils.jsx";
import getEventKeys from "../../../Api/getEventKeys";
import getProfileKey from "../../../Api/getProfileKey.jsx"; 
import { IoShareSocialSharp } from "react-icons/io5";
import Modal from "react-bootstrap/Modal";
import DataGrid, {
  Column,
  Paging,
  SearchPanel,
  Sorting,
  FilterRow,
  HeaderFilter,
  FilterPanel,
  Export,
} from "devextreme-react/data-grid";
import { useScreenDetector } from "../../../components/deviceHook.jsx";
import ShareToSocialMedia_artist from "./ShareToSocialMedia_artist.jsx";
import { size } from "lodash";

export default function MyCalendar_artist(props) {
  const COUNTRY_KEY = getEventKeys().countryKey;
  const EVENT_KEY = getEventKeys().eventKey;
  const PROFILE_KEY = getProfileKey().profileKey.toString();
  const { isMobile, isTablet, isDesktop } = useScreenDetector();
  let { roleid } = props;

  const [profileData, setProfileData] = useState({});

  const token = localStorage.getItem("MDnD_auth");
  
  const [calendarFilter, setCalendarFilter] = useState([]);

  const [calendarCollection, setCalendarCollection] = useState({
    calendarData: [],
    firstdate: null,
  });

  useEffect(() => {
    if (roleid) {
      mutationGetCalendar.mutate();
    }
  }, []);

  const GetCalendar = () => GET_MYCALENDAR_FROM_BACKEND(GET_CALENDAR);

  const GET_MYCALENDAR_FROM_BACKEND = async (GET_CALENDAR) => {
    try {
      const response = await axios({
        method: "POST",
        url: `${BASEPATH}${GET_CALENDAR}`,

        data: {
          country_id: 101,
          role_id: roleid ? roleid : "",
        },
        headers: {
          mdndauth: `${token}`,
        },

        timeout: 60000,
        responseType: "json",
      });
      return response.data;
    } catch (error) {
      console.error(error);
    }
  };

const mutationGetCalendar = useMutation({
    mutationKey: ["get_my_calendar"],
    mutationFn: () => GetCalendar(),
    onSuccess: (data) => {
      if (data.status === "success") {
       
        setCalendarCollection((prevState) => ({
          ...prevState,
           calendarData: data.data
                 }));
      } else {
        setCalendarCollection((prevState) => ({
          ...prevState,
          calendarData: "",
        }));
      }
    },
    onError: (error) => {
      setCalendarCollection((prevState) => ({
        ...prevState,
        calendarData: "",
      }));
    },
  });

  
  const encodeBase64_new = (str, key) => {
    const prefix = key?.toString();
    const combinedStr = prefix + str.toString();
    return btoa(combinedStr);
  };

  const selectedDetailsEvent = (cellData) => {
    const encyptedData = customEncrypt("no");
    const modifiedTitle = cellData?.data?.event_title
      ? cellData?.data?.event_title.split(" ").join("_")
      : "Event";
    const url = `/event/${modifiedTitle}?ci=${encodeBase64_new(
      Number(101),
      COUNTRY_KEY,
    )}&e=${encodeBase64_new(
      cellData?.data?.event_id,
      EVENT_KEY,
    )}&editEvent=${encyptedData}`;

    window.open(url, "_blank");
  };
 
  // const renderticketingOption = (cellInfo) => {
  //   const formattedString = cellInfo.data?.ticketing_option
  //     ? cellInfo.data?.ticketing_option.charAt(0).toUpperCase() +
  //       cellInfo.data?.ticketing_option.slice(1).toLowerCase()
  //     : "";

  //   return (
  //     <>
  //       <p
  //         className="button m-0 text-center"
  //         style={{
  //           padding: "6px 24px",
  //           height: "auto",
  //           fontSize: "12px",
  //           width: "fit-content",
  //           backgroundColor:
  //             cellInfo.data?.ticketing_option === "free" ||
  //             cellInfo.data?.ticketing_option === "register"
  //               ? "green"
  //               : "#3f00ff",
  //         }}
  //       >
  //         {formattedString}
  //       </p>
  //     </>
  //   );
  // };
const renderticketingOption = (ticketingOption,button_text) => {
    // const formattedString = ticketingOption
    //   ? ticketingOption.charAt(0).toUpperCase() +
    //   ticketingOption.slice(1).toLowerCase()
    //   : "";
  
    return (
      <p
        className="button m-0 text-center"
        style={{
          padding: "6px 24px",
          height: "auto",
          fontSize: "12px",
          width: "fit-content",
          backgroundColor:
            ticketingOption === "free" || ticketingOption === "register"
              ? "green"
              : "#3f00ff",
        }}
      >
        {/* {formattedString} */}
        {button_text}
      </p>
    );
  };
  const formatDate = (dateString) => {
  const [day, month, year] = dateString.split("-");
  const date = new Date(`${year}-${month}-${day}`);
  
  // Get day with suffix (1st, 2nd, 3rd, etc.)
  const dayNum = parseInt(day, 10);
  const suffix =
    dayNum % 10 === 1 && dayNum !== 11
      ? "st"
      : dayNum % 10 === 2 && dayNum !== 12
      ? "nd"
      : dayNum % 10 === 3 && dayNum !== 13
      ? "rd"
      : "th";

  // Get short month name (Jan, Feb, Mar, ...)
  const monthName = date.toLocaleString("en-US", { month: "short" });

  return `${monthName} ${dayNum}${suffix}`;
};
  return (
    <>
      {mutationGetCalendar.isLoading ? (
        <div className="skeleton-loader">
          <Skeleton count={5} height={650} />
        </div>
      ) : (
        <>
          {
          calendarCollection.calendarData &&
          calendarCollection.calendarData.length > 0 ? (
            <>
            <div>
              {/* <div className="d-flex justify-content-end">
              <button className="" onClick={handleSlideShow}>
                  <i aria-hidden="true">
                    {" "}
                      <IoShareSocialSharp />
                  </i> 
                </button>
              </div> */}
              <div style={{display:"flex", 
              alignItems:"center",
              gap:"10px",
              padding:"12px 16px",
              backgroundColor:"#f6f3ff",
              border:"1px solid #e6e0ff",
              borderBottom:"none",
              }}>
                <label style={{fontSize:"14px",
                fontWeight:"600",
                color:"#333",
                }}>
                  Select</label>

                <select className="calendar-filter-select" value={calendarFilter} 
                 onChange={(e)=>setCalendarFilter(e.target.value)}
                 style={{
                  padding:"6px",
                  fontSize:"12px",
                  borderRadius:"6px",
                  border:"1px solid #ccc",
                  outline:"none",
                  cursor:"pointer",
                  backgroundColor:"#fff",
                 }}
                 >
                 </select>
              </div>
              <DataGrid
                dataSource={ calendarCollection.calendarData || []}
                scrolling={true}
                scrollEnable={true}
                searchPanel={{ visible: false }}
                noDataText={`No events found`}
                showBorders={true}
                className="dataGridWidth"
                rowAlternationEnabled={true}
                onRowClick={(cellData) => selectedDetailsEvent(cellData)}
                onRowPrepared={(e) => {
                  e.rowElement.style.cursor = "pointer";
                }}
                onContentReady={(e) => {
                  const noDataElement = e.element.querySelector(
                    ".dx-datagrid-nodata",
                  );
                  if (noDataElement) {
                    noDataElement.style.color = "red"; // Text color
                    noDataElement.style.fontSize = "18px"; // Font size
                    noDataElement.style.fontWeight = "bold"; // Bold text
                    noDataElement.style.textAlign = "center"; // Center alignment
                    noDataElement.style.padding = "10px"; // Padding
                  }
                }}
                width={"100%"}
              >
                <FilterRow visible={false} />
                <FilterPanel visible={false} />

                <HeaderFilter visible={false} />
                <Sorting mode="multiple" />
             
                <Column
                  caption="Date & Time"
                  minWidth={100}
                  cellRender={({ data }) => {
                  return (
                    <div>
                      <div className="text-gray-500 text-sm">{data.event_day} <br /><b>{formatDate(data.event_date)}</b> <br/>
                      {data.display_time} </div>
                    </div>
                  );
                }}></Column>
{/*                 
                 <Column
                caption="Organiser & Venue"
                 minWidth={100}
                //dataField="organiser_name"
                cellRender={({ data }) => {
                  return (
                    <div>
                      <div className="text-gray-500 text-sm">
                        <p style={{textWrap:"auto"}} className="ellipsis2Lines"><b>{data.organiser_name}</b></p>
                        <p style={{textWrap:"auto"}} className="ellipsis2Lines">{data.venue_name}</p>
                       </div>
                    </div>
                  );
                }}
              /> */}
             <Column
                caption="Organiser"
                 minWidth={100}
                cellRender={({ data }) => {
                  const quickAddOrganisers = JSON.parse(data.quickadd_organisers || "[]");
                  const validOrganisers = quickAddOrganisers.filter(org => org && org !== "null");
                  const organisers = validOrganisers.length > 0 ? validOrganisers.join(", ") : data.organiser_name;
                  return (
                    <div>
                      <div className="text-gray-500 text-sm">
                        {/* <p style={{textWrap:"auto"}} className="ellipsis3Lines"><b>{data.organiser_name}</b></p> */}
                        <p style={{textWrap:"auto"}} className="ellipsis3Lines"><b>{organisers}</b></p>
                       </div>
                    </div>
                  );
                }}
               ></Column>
            <Column
              caption="Venue & Tickets"
              //minWidth={100}
              cellRender={({ data }) => {
                return(
                <div>
                <p style={{textWrap:"auto"}} className="ellipsis3Lines">{data.venue_name}</p>
                {renderticketingOption(data.ticketing_option,data.button_text)}
                </div>
                )
              }
            }
              // width={gridWidthConif(isMobile, isTablet, isDesktop)}
            />
             
           <Paging defaultPageSize={15} /> 
                <Export enabled={false} allowExportSelectedData={false} />
            </DataGrid>
             
            </div>
            </>
          ) : (
            <NoDataFound />
          )}
        </>
      )}
    </>
  );
}


