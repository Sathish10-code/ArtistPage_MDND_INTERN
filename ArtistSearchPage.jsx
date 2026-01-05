import { useState, useEffect, useRef, useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
// import "../OrganiserScreen/SearchOrganiser.css";
import "./ArtistSearchPage.css";
import CustomSelect from "../../RagaBank/CustomSelect.jsx";
import SearchBar from "./SearchBar.jsx";
import { BASEPATH } from "../../config/config";
import { FaFilter } from "react-icons/fa";
import AuthContext from "../../context/AuthContext.jsx";

// import BannerForAll from "../../Dashboard/BannerForAll.jsx";

export default function ArtistSearchPage({
  onSearch = (q, filters) => console.log("search", q, filters),
}) {
  
  // const MAIN_CATEGORY_CACHE_KEY="artist_main_categories_cache";
  const SEARCH_STATE_KEY = "artist_search_state";
  const isRestoringRef = useRef(false);

  const getCache = (key)=>{
    try{
      const cached = localStorage.getItem(key);
      return cached ? JSON.parse(cached):null;
    }catch{
      return null;
    }
  };
  const setCache = (key,data)=>{
    try{
      localStorage.setItem(key, JSON.stringify(data));
      console.log("Cached:", key)
    }catch{}
  };

  const getSearchCacheKey = ({mode,query,filters,offset})=>{
    if(mode==="search"){
      return `artist_search::${query}::${offset}`;
    }
    return `artist_filter::${JSON.stringify(filters)}::${offset}`;
  };

  const FILTER_STORAGE_KEY = `artist_filters_state`;

  const encodeBase64_new = (str, key) => {
    const prefix = key?.toString();
    const combinedStr = prefix + str.toString();
    return btoa(combinedStr);
  }
  
  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef(null);
  const hasRestoredRef = useRef(false);
  const resultsRef = useRef(null); 
  const { user } = useContext(AuthContext) || {};

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({
    city: "",
    country: "",
    mainCategory: "",
    subCategory: "",
  });

  const [searchCollection, setsearchCollection] = useState({
    searchData: [],
  });
  const [searchtextstate, setSearchTextState] = useState("");
  const [hasMoreData, setHasMoreData] = useState(true);
  const [currentOffset, setCurrentOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const [showResultsTitle, setShowResultsTitle] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [resultType, setResultType] = useState("search");
  const [showLoginSnack, setShowLoginSnack] = useState(false);
  const [snackMsg, setSnackMsg] = useState("");
  const [followMap, setFollowMap] = useState({});
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  
  const sortByKey = (arr, key) => {
    return [...(arr || [])].sort((a, b) => {
      const aVal = (a?.[key] ?? "").toString();
      const bVal = (b?.[key] ?? "").toString();
      return aVal.localeCompare(bVal, "en", { sensitivity: "base" });
    });
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (showLoginSnack) {
      const t = setTimeout(() => setShowLoginSnack(false), 3000);
      return () => clearTimeout(t);
    }
  }, [showLoginSnack]);

  const clearFilters = () =>
    setFilters({ city: "", country: "", mainCategory: "", subCategory: "" });

  const buildFollowMapFromResults = (arr = []) => {
    const map = {};
    (arr || []).forEach((a) => {
      const id = a.role_id ?? a.artist_id ?? a.id;
      if (typeof id !== "undefined") {
        map[String(id)] = Boolean(a.is_following || a.is_followed || a.following_flag || false);
      }
    });
    setFollowMap((prev) => ({ ...prev, ...map }));
  };
  const toggleFollowApi = async (artist) => {
    if (!user) {
      return { success: false, status: "not_logged_in" };
    }
    const follower_roleid = Number(user?.role_id);
    const user1_roleid = follower_roleid;
    const user1_loginid = Number(user?.login_id);
    const following_roleid = Number(artist?.role_id);
    const user2_roleid = following_roleid;
    const user2_loginid = Number(artist?.login_id);
    const payload = {
      follower_roleid,
      following_roleid,
      user1_loginid,
      user1_roleid,
      user2_loginid,
      user2_roleid,
    };

    try {
      const resp = await axios.post(
        "https://api.mdnd.in/post/user_follow",
        payload,
        {
          headers: {
            Authorization: `Bearer ${user?.token}`,
          },
        }
      );

      if (resp?.data?.status === "success") {
        return { success: true, data: resp.data };
      }

      return { success: false, data: resp.data };
    } catch (err) {
      console.log("FOLLOW API ERROR:", err);
      return { success: false, error: err };
    }
  };
  const performSearch = async (text, offset = 0) => {
    const searchtext = (text ?? "").trim();
    if (!searchtext) return;

    const cacheKey = getSearchCacheKey({
      mode:"search",
      query:searchtext,
      offset,
    });

    const cached = getCache(cacheKey);
    if(cached){
      setsearchCollection((prev)=>({
        searchData:
          offset===0?cached.results : [...prev.searchData,...cached.results],
      }));
      setHasMoreData(cached.hasMoreData);
      return;
    }

    setLoading(true);

    try {
      const resp = await axios.post(
        `${BASEPATH}profiles/search_artist_by_name`,
        {
          artist_name: searchtext,
          limit: 15,
          offset: offset,
        }
      );
      const data = resp?.data?.data || [];
      const hasMore = data.length===15;

      setsearchCollection((prev) => ({
        searchData:
          offset === 0
            ? data
            : [...prev.searchData, ...data], 
      }));
      setHasMoreData(hasMore);

      setCache(cacheKey,{
        results:data,
        hasMoreData:hasMore,
      });
      // buildFollowMapFromResults(data);
    } catch (err) {
      console.error("SEARCH API ERROR:", err);
    } finally {
      setLoading(false);
    }
  };


  const performFilterSearch = async (overrideFilters, offset = 0) => {
    const activeFilters = overrideFilters || filters;

    const cacheKey = getSearchCacheKey({
      mode:"filter",
      filters:activeFilters,
      offset,
    });
    const cached = getCache(cacheKey);
    if(cached){
      setsearchCollection((prev)=>({
        searchData: offset===0 ? cached.results :[...prev.searchData,...cached.results],
      }));
      setHasMoreData(cached.hasMoreData);
      return;
    }
    setLoading(true);
    try {
    const body = {
      limit: 15,
      offset: offset,
    };

    if (activeFilters.mainCategory) body.artist_maincate = Number(activeFilters.mainCategory);
    if (activeFilters.subCategory) body.artist_subcate = Number(activeFilters.subCategory);
    if (activeFilters.country) body.country_id = Number(activeFilters.country);
    if (activeFilters.city) body.city_id = Number(activeFilters.city);
     const resp = await axios.post(
        `${BASEPATH}profiles/get_artist_filter`,
        body
      );

      const data = resp.data?.data||[];
      const hasMore = data.length ===15;

      setsearchCollection((prev) => ({
        searchData:
          offset === 0
            ? data
            : [...prev.searchData, ...data],
      }));

      setHasMoreData(hasMore);

      setCache(cacheKey,{
        results:data,
        hasMoreData:hasMore,
      })
    }  finally {
      setLoading(false);
    }
  };

  const handleSearch = (searchQuery) => {
    const searchtext = searchQuery.trim();
    if (!searchtext) {
      console.log("Empty search, ignoring");
      return;
    }
    setResultType("search");
    setShowResultsTitle(true);
    setHasSearched(true);
    setSearchTextState(searchtext);
    setCurrentOffset(0);
    setHasMoreData(true);

    performSearch(searchtext, 0);
    onSearch(searchtext, filters);

    navigate(`/artist?searchword=${encodeURIComponent(searchtext)}`, {
      state: { searchtext, filters, resultType: "search" },
      replace: true,
    });
  };

  useEffect(()=>{
    const saved = localStorage.getItem(SEARCH_STATE_KEY);
    if(!saved) return;
    const{
      mode,
      query:savedQuery,
      results=[],
      filters:savedFilters,
      offset=0,
    }= JSON.parse(saved);
    // hasRestoredRef.current = true;
    isRestoringRef.current=true;
    setResultType(mode);
    setQuery(savedQuery||"");
    setSearchTextState(savedQuery||"");
    setFilters(savedFilters||{});
    setsearchCollection({searchData:results});
    setCurrentOffset(offset);
    setHasSearched(true);
    setShowResultsTitle(true);

    if(mode==="search"){
      performSearch(savedQuery,offset);
    }
    // else{
    //   performFilterSearch(savedFilters,offset);
    // }
  },[]);

  useEffect(() => {
    if(isRestoringRef.current) return;
  if (resultType !== "search") return;
  if (!searchtextstate) return;

  performSearch(searchtextstate, currentOffset);
}, [searchtextstate, currentOffset, resultType]);


  useEffect(() => {
    if (searchInputRef.current) searchInputRef.current.focus();
  }, []);





  const handleArtist = (artist) => {
    if (!artist) return;

    localStorage.setItem(
      SEARCH_STATE_KEY,
      JSON.stringify({
        mode:resultType,
        query:resultType==="search"?searchtextstate:"",
        filters,
        results:searchCollection.searchData,
        offset:currentOffset,
      })
    );
    const profileName = artist.profile_name || "";
    const roleIdValue = artist.role_id || "";
    const rid = encodeBase64_new(roleIdValue, "arr");


    navigate(
      `/artist/${profileName}?rid=${rid}`,
      {
        state:{
          filters,
          resultType,
          searchtext:
            resultType === "search" ? searchtextstate:"",
        },
      }
    );
  };

  const handleFollowFromList = async (artist, desiredState, cb) => {
    if (!user) {
      setSnackMsg("Please login to follow this artist");
      setShowLoginSnack(true);
      if (cb) cb(false);
      return;
    }

    const roleIdKey = String(artist.role_id ?? artist.artist_role_id ?? artist.id ?? "");
    setFollowMap((prev) => ({ ...prev, [roleIdKey]: desiredState }));
    const resp = await toggleFollowApi(artist);
    if (!resp.success) {
      setFollowMap((prev) => ({ ...prev, [roleIdKey]: !desiredState }));
      if (cb) cb(false);
      setSnackMsg("Failed to update follow. Try again.");
      setShowLoginSnack(true);
      return;
    }

    const apiData = resp.data?.data;
    const followedId = apiData?.following_role_id;

    if (followedId) {
      setFollowMap((prev) => ({
        ...prev,
        [roleIdKey]: true,
      }));
      if (cb) cb(true);
    } else {
      setFollowMap((prev) => ({
        ...prev,
        [roleIdKey]: desiredState,
      }));
      if (cb) cb(true);
    }
  };
  const [mainCategories, setMainCategories] = useState([]);
  const [mainCatLoading, setMainCatLoading] = useState(false);

  const MAIN_CATEGORY_CACHE_KEY = "artist_main_categories";
  const fetchMainCategories = async () => {
    const cached = getCache(MAIN_CATEGORY_CACHE_KEY);
    if(cached){
      console.log("Main categories from cache");
      setMainCategories(cached);
      return;
    }
    try {
      setMainCatLoading(true);

      const mainCategoryResult = await axios.get(
        `${BASEPATH}profiles/list_artist_maincategory`
      );

      const categories = mainCategoryResult.data?.data || [];
      setMainCategories(categories);
      setCache(MAIN_CATEGORY_CACHE_KEY,categories);
    } catch (err) {
      console.error("Error fetching main categories:", err);
    } finally {
      setMainCatLoading(false);
    }
  };


  const [subCategories, setSubCategories] = useState([]);
  const [subCatLoading, setSubCatLoading] = useState(false);
  const [subCatError, setSubCatError] = useState(null);

  const fetchSubCategories = async (mainCateId) => {
    if (!mainCateId) {
      setSubCategories([]);
      return;
    }
    const cacheKey = `artist_sub_categories_${mainCateId}`;
    const cached = getCache(cacheKey);

    if(cached){
      console.log("Sub categories from cache");
      setSubCategories(cached);
      return;
    }
    console.log("Sub Categories from API");

    try {
      setSubCatLoading(true);
      

      const payload = {
        maincategory_id: Number(mainCateId),
      };

      const res = await axios.post(
        `${BASEPATH}profiles/list_artist_subcategory`,
        payload
      );

      const subcats = res.data?.data || [];
      setSubCategories(subcats);
      setCache(cacheKey,subcats);
    } catch (err) {
      console.error("Error fetching sub categories:", err);
      console.error("Backend says:", err.response?.data);
      setSubCatError("Failed to load sub categories");
      setSubCategories([]);
    } finally {
      setSubCatLoading(false);
    }
  };

  const [country, setCountry] = useState([]);
  const [countryLoading, setCountryLoading] = useState(false);

  const fetchCountry = async (mainCateId, subCateId) => {
    if (!mainCateId) {
      setCountry([]);
      return;
    }

    const cacheKey = `artist_countries_${mainCateId}_${subCateId||0}`;
    const cached = getCache(cacheKey);
    
    if(cached){
      console.log("Countries from cache");
      setCountry(cached);
      return;
    }
    console.log("Countries from API");
    try {
      setCountryLoading(true);

      const payload = {};
      if (mainCateId) payload.main_cat_id = Number(mainCateId);
      if (subCateId) payload.sub_cat_id = Number(subCateId);

      const countryResult = await axios.post(
        `${BASEPATH}profiles/get_artist_country_based_on_category`,
        payload
      );

      const countries = countryResult.data?.data || [];
      setCountry(countries);
      setCache(cacheKey, countries);
    } catch (err) {
      console.error("Error fetching countries:", err.response?.data || err);
      setCountry([]);
    } finally {
      setCountryLoading(false);
    }
  };

  const [cities, setCities] = useState([]);
  const [cityLoading, setCityLoading] = useState(false);

  const fetchCities = async (mainCateId, subCateId, countryId) => {
    if (!countryId) {
      setCities([]);
      return;
    }

    const cacheKey = `artist_cities_${mainCateId}_${subCateId}_${countryId}`;
    const cached = getCache(cacheKey);
    if (cached) {
      console.log("Cities from cache");
      setCities(cached);
      return;
    }
    try {
      setCityLoading(true);
      const payload = {};
      if (mainCateId) payload.main_cat_id = Number(mainCateId);
      if (subCateId) payload.sub_cat_id = Number(subCateId);
      if (countryId) payload.country_id = Number(countryId);
      const cityResult = await axios.post(
        `${BASEPATH}profiles/get_artist_city_based_on_category`,
        payload
      );

      const cityData = cityResult.data?.data || [];
      setCities(cityData);
      setCache(cacheKey,cityData);
    } catch (err) {
      console.error(
        "Error fetching cities:",
        err.response?.data || err.message
      );
      setCities([]);
    } finally {
      setCityLoading(false);
    }
  };

  const mainCategoryOptions = sortByKey(mainCategories, "main_cate_name").map((cat) => ({
    value: cat.main_cate_id,
    label: cat.main_cate_name,
  }));

  const subCategoryOptions = sortByKey(subCategories, "sub_cat_name").map((sub) => ({
    value: sub.sub_cat_id,
    label: sub.sub_cat_name,
  }));

  const countryOptions = sortByKey(country.filter((c) => c.country_name), "country_name").map(
    (c) => ({
      value: c.country_id,
      label: c.country_name,
    })
  );

  const cityOptions = sortByKey(cities, "city_name").map((city) => ({
    value: city.city_id,
    label: city.city_name,
  }));
  const hasLoadedMainCats = useRef(false);
  useEffect(() => {
    if(hasLoadedMainCats.current) return;
    hasLoadedMainCats.current=true;
    fetchMainCategories();
  }, []);

  useEffect(() => {
    fetchSubCategories(filters.mainCategory);
  }, [filters.mainCategory]);

  useEffect(() => {
    fetchCountry(filters.mainCategory, filters.subCategory);
  }, [filters.mainCategory, filters.subCategory]);

  useEffect(() => {
    fetchCities(filters.mainCategory, filters.subCategory, filters.country);
  }, [filters.mainCategory, filters.subCategory, filters.country]);

  useEffect(() => {
  if (hasRestoredRef.current) return;
  if (!location.state) return;

  hasRestoredRef.current = true;

  }, [location.state]);

  useEffect(()=>{
    const saved = localStorage.getItem(FILTER_STORAGE_KEY);
    if(!saved) return;

    const {filters:savedFilters,resultType} = JSON.parse(saved);

    if(resultType!=="filter") return;
    isRestoringRef.current = true;
    hasRestoredRef.current = true; 
    setFilters(savedFilters);
    setResultType("filter");
    setHasSearched(true);
    setShowResultsTitle(true);
    setCurrentOffset(0);
    setHasMoreData(true);
    performFilterSearch(savedFilters, 0);
  },[]);

  const renderFiltersForm = () => (
    <form onSubmit={(e) => e.preventDefault()} className="filters-form">
      <div
        className={`filter-field ${filters.mainCategory ? "filter-field--has-value" : ""}`}
      >
        {filters.mainCategory && <span className="filter-floating-label">Main Category</span>}
        <CustomSelect
          label={filters.mainCategory ? "" : "Main Category"}
          data={mainCategories}
          displayExpr="main_cate_name"
          valueExpr="main_cate_id"
          value={filters.mainCategory}
          placeholder={mainCatLoading ? "Loading..." : "Select Main Category"}
          disabled={mainCatLoading}
          onChange={(value) => {
            setFilters((prev) => ({
              ...prev,
              mainCategory: value,
              subCategory: "",
              country: "",
              city: "",
            }));
            setQuery("");
          }}
        />
      </div>

      <div className={`filter-field ${filters.subCategory ? "filter-field--has-value" : ""}`}>
        {filters.subCategory && <span className="filter-floating-label">Sub Category</span>}
        <CustomSelect
          label={filters.subCategory ? "" : "Sub Category"}
          data={subCategories}
          displayExpr="sub_cat_name"
          valueExpr="sub_cat_id"
          value={filters.subCategory}
          placeholder={
            !filters.mainCategory
              ? "Select Main Category First"
              : subCatLoading
                ? "Loading..."
                : "Select Sub Category"
          }
          disabled={!filters.mainCategory || subCatLoading}
          onChange={(value) =>
            setFilters((prev) => ({ ...prev, subCategory: value }))
          }
        />
      </div>

      <div className={`filter-field ${filters.country ? "filter-field--has-value" : ""}`}>
        {filters.country && <span className="filter-floating-label">Country</span>}
        <CustomSelect
          label={filters.country ? "" : "Country"}
          data={country}
          displayExpr="country_name"
          valueExpr="country_id"
          value={filters.country}
          placeholder="Select Country"
          disabled={countryLoading}
          onChange={(value) => {
            setFilters((prev) => ({ ...prev, country: value, city: "" }));
            setQuery("");
          }}
        />
      </div>

      <div className={`filter-field ${filters.city ? "filter-field--has-value" : ""}`}>
        {filters.city && <span className="filter-floating-label">City</span>}
        <CustomSelect
          label={filters.city ? "" : "City"}
          data={cities}
          displayExpr="city_name"
          valueExpr="city_id"
          value={filters.city}
          placeholder={
            !filters.country ? "Select Country First" : "Select City"
          }
          disabled={!filters.country || cityLoading}
          onChange={(value) =>
            setFilters((prev) => ({ ...prev, city: value }))
          }
        />
      </div>

      <div className="filters-actions fixed-actions">
        <button
          type="button"
          className="btn-reset"
          onClick={() => {
            Object.keys(localStorage).filter(k=>
              k.startsWith("artist_search::")||
              k.startsWith("artist_filter::")
            )
            .forEach(k=>localStorage.removeItem(k));

            localStorage.removeItem(SEARCH_STATE_KEY);
            localStorage.removeItem(FILTER_STORAGE_KEY);

            clearFilters();
            setHasSearched(false);
            setShowResultsTitle(false);
            setsearchCollection({ searchData: [] });
            setResultType("search");
            setQuery("");
            setSearchTextState("");
            navigate("/artist", { replace: true });
          }}
        >
          Reset
        </button>

        <button
          type="button"
          className="btn-apply"
          disabled={
            !(
              filters.mainCategory &&
              filters.subCategory &&
              filters.country &&
              filters.city
            )
          }
          onClick={() => {
  if (!(filters.mainCategory && filters.subCategory && filters.country && filters.city)) {
    return;
  }

  setsearchCollection({searchData:[]});
  setCurrentOffset(0);
  setHasMoreData(true);


  const payload = {
    filters,
    resultType: "filter",
  };

  localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(payload));
  setQuery("");
  setSearchTextState("");
  setResultType("filter");
  setHasSearched(true);
  setShowResultsTitle(true);

  performFilterSearch(filters, 0);

  navigate("/artist", { replace: true });
            if (isMobile) {
              setShowMobileFilters(false);
              setTimeout(() => {
                if (resultsRef.current) {
                  resultsRef.current.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }
              }, 50);
            }
          }}
        >
          Apply
        </button>
      </div>
    </form>
  );

  useEffect(() => {
    if (!isMobile) {
      document.body.style.overflow = "";
      return;
    }

    if (showMobileFilters) {
      const headerEl = document.querySelector("header");
      const headerHeight = headerEl ? Math.ceil(headerEl.getBoundingClientRect().height) : 64;
      document.documentElement.style.setProperty("--mobile-filters-top", `${headerHeight}px`);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobile, showMobileFilters]);

  const loadMore = () => {
    if (loading || !hasMoreData) return;

    const nextOffset = currentOffset + 15;
    setCurrentOffset(nextOffset);

    if (resultType === "search") {
      performSearch(searchtextstate, nextOffset);
    } else {
      performFilterSearch(filters, nextOffset);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (loading || !hasMoreData) return;

      const scrollTop = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      if (windowHeight + scrollTop >= documentHeight - 5) {
        loadMore();
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loading, hasMoreData, currentOffset, resultType, searchtextstate, filters]);



const normalizeArtistPhoto = (artist) => {
  let photo = artist.artist_images;
  // console.log("ARTIST OBJECT ", artist);
  if (Array.isArray(photo)) {
    photo = photo[0];
  }


  if (photo && typeof photo === "object") {
    photo = photo.image || photo.path || "";
  }

  if (!photo) {
    photo =
      artist.profile_photo ||
      artist.profile_pic ||
      artist.artist_profile ||
      artist.profile ||
      artist.image ||
      artist.artist_photo||
      "";
  }

  if (!photo || typeof photo !== "string") return "";

  photo = photo.trim();

  if (photo.startsWith("http")) return photo;

  if (!photo.includes(".")) return "";

  return `https://api.mdnd.in/public/images/artist_images/${photo}`;
};

  const handleQueryChange = (value) => {
    setQuery(value);
    if(isRestoringRef.current) return;
    if (value.trim()) {
      clearFilters();
      setResultType("search");
    }

    if (!value.trim()) {
      setSearchTextState("");
      setsearchCollection({ searchData: [] });
      setNoResults(false);
      setHasMoreData(false);
      setCurrentOffset(0);
      setHasSearched(false);
      setShowResultsTitle(false);
    }
  };
  useEffect(()=>{
    if(isRestoringRef.current){
      isRestoringRef.current=false;
    }
  },[searchCollection.searchData])
  return (
    <>
      <div className="search-page-wrapper">
        <div className="banner-with-text">
          {/* <div className="mt-5 mt-lg-0">
            <BannerForAll pagename="eventpage" />
          </div> */}
          <p className="info-text banner-below-text">
            If you're an artist and would like your name to appear in the search,{" "}
            <span
              className="register-link"
              onClick={() => navigate("/register")}
            >
              Click to Register
            </span>
          </p>
        </div>

        <div className="search-main-layout p-0">
          {isMobile && showMobileFilters && (
            <div
              className="filter-backdrop"
              onClick={() => setShowMobileFilters(false)}
            />
          )}
          <aside
            className={`filter-panel ${isMobile ? "mobile top-sheet" : ""} ${
              isMobile && showMobileFilters ? "show" : "" }`} >

            <div className="filters-pannel">
              <div className="filters-box">
                <div className="filters-header">
                  <p className="filters-title"><FaFilter size={isMobile ? 23 : 21}/>Filters</p>
                  {isMobile && (
                    <button
                      className="filters-close"
                      onClick={() => setShowMobileFilters(false)}
                      aria-label="Close filters"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className={`filter-field ${filters.mainCategory ? "filter-field--has-value" : ""}`}>
                  <CustomSelect
                    label="Main Category"
                    data={mainCategories}
                    displayExpr="main_cate_name"
                    valueExpr="main_cate_id"
                    value={filters.mainCategory}
                    placeholder={mainCatLoading ? "Loading..." : "Select Main Category"}
                    disabled={mainCatLoading}
                    onChange={(value) => {
                      setFilters((prev) => ({
                        ...prev,
                        mainCategory: value,
                        subCategory: "",
                        country: "",
                        city: "",
                      }));
                      setQuery("");
                    }}
                  />
                </div>
                <div className={`filter-field ${filters.subCategory ? "filter-field--has-value" : ""}`}>
                  <CustomSelect
                    label="Sub Category"
                    data={subCategories}
                    displayExpr="sub_cat_name"
                    valueExpr="sub_cat_id"
                    value={filters.subCategory}
                    placeholder={
                      !filters.mainCategory
                        ? "Select Main Category First"
                        : subCatLoading
                          ? "Loading..."
                          : "Select Sub Category"
                    }
                    disabled={!filters.mainCategory || subCatLoading}
                    onChange={(value) =>
                      setFilters((prev) => ({ ...prev, subCategory: value }))
                    }
                  />
                </div>
                <div className={`filter-field ${filters.country ? "filter-field--has-value" : ""}`}>
                  <CustomSelect
                    label="Country"
                    data={country}
                    displayExpr="country_name"
                    valueExpr="country_id"
                    value={filters.country}
                    placeholder="Select Country"
                    disabled={countryLoading}
                    onChange={(value) => {
                      setFilters((prev) => ({ ...prev, country: value, city: "" }));
                      setQuery("");
                    }}
                  />
                </div>
                <div className={`filter-field ${filters.city ? "filter-field--has-value" : ""}`}>
                  <CustomSelect
                    label="City"
                    data={cities}
                    displayExpr="city_name"
                    valueExpr="city_id"
                    value={filters.city}
                    placeholder={
                      !filters.country ? "Select Country First" : "Select City"
                    }
                    disabled={!filters.country || cityLoading}
                    onChange={(value) =>
                      setFilters((prev) => ({ ...prev, city: value }))
                    }
                  />
                </div>
                <div className="filters-actions">
                  <button 
                    className="apply-btn" 
                    onClick={() => {
                      Object.keys(localStorage).filter(k=>
                        k.startsWith("artist_search::")||
                        k.startsWith("artist_filter::")
                      )
                      .forEach(k=>localStorage.removeItem(k));

                      localStorage.removeItem(SEARCH_STATE_KEY);
                      localStorage.removeItem(FILTER_STORAGE_KEY);

                      clearFilters();
                      setHasSearched(false);
                      setShowResultsTitle(false);
                      setsearchCollection({ searchData: [] });
                      setResultType("search");
                      setQuery("");
                      setSearchTextState("");
                      navigate("/artist", { replace: true });
                    }}
                  >
                    Reset
                  </button>
                  <button
                    className="apply-btn"
                    onClick={() => {
                      if (!(
                        filters.mainCategory &&
                        filters.subCategory &&
                        filters.country &&
                        filters.city
                      )) {
                        return;
                      }

                      localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters));
                      setQuery("");
                      setSearchTextState("");
                      setResultType("filter");
                      setHasSearched(true);
                      setShowResultsTitle(true);

                      performFilterSearch(filters, 0);
                      setCurrentOffset(0);
                      setHasMoreData(true);

                      navigate("/artist", {
                        state: {
                          searchtext: "",
                          filters,
                          resultType: "filter",
                        },
                        replace: true,
                      });

                      if (isMobile) {
                        setShowMobileFilters(false);
                      }
                    }}
                    disabled={!(
                      filters.mainCategory &&
                      filters.subCategory &&
                      filters.country &&
                      filters.city
                    )}
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </aside>
          <main className="right-panel">
            <div className="organiser-header-box">
              <p className="bold-text">Artists</p>
              <p className="organiser-sub">
                Discover Artists <br />
                <span className="small-text">Either use filters / search by name</span>
              </p>
            </div>

            {/* MOBILE SEARCH BAR */}
            {isMobile && (
              <div className="mobile-top-bar">
                <SearchBar
                  query={query}
                  onQueryChange={handleQueryChange}
                  onSearch={handleSearch}
                  onToggleFilter={() => setShowMobileFilters(true)}
                  isMobile={true}
                  placeholder="Search by artist name"
                  loading={loading}
                  showFilterButton={true}
                  minSearchLength={2}
                  debounceDelay={600}
                  className="artist-search-bar-mobile"
                />
              </div>
            )}

            {/* DESKTOP SEARCH BAR */}
            {!isMobile && (
              <div className="search-container">
                <SearchBar
                  query={query}
                  onQueryChange={handleQueryChange}
                  onSearch={handleSearch}
                  placeholder="Search by artist name"
                  loading={loading}
                  showFilterButton={false}
                  minSearchLength={2}
                  debounceDelay={600}
                  className="artist-search-bar-desktop"
                  showEnterToSearch={true}
                />
              </div>
            )}

            {/* RESULTS */}
            <div className="results-section" ref={resultsRef}>
              {showResultsTitle && (
                <h6 className="results-title">
                  {resultType === "search" ? "Search Results" : "Filter Results"}
                </h6>
              )}
              
              {searchCollection.searchData && searchCollection.searchData.length > 0 ? (
                searchCollection.searchData.map((artist, idx) => {
                  const roleId = artist.role_id ?? artist.artist_role_id ?? artist.id ?? idx;
                  const isFollowed = !!followMap[String(roleId)];
                  // const photo = artist.artist_images ||artist.profile_pic ||artist.profile_photo ||artist.image;
                  let photos = normalizeArtistPhoto(artist);
                  return (
                    <div
                      key={roleId}
                      className="Organiser-card"
                      onClick={() => handleArtist(artist)}
                    >
                      <div className="organiser-left">
                        <div className="organiser-avatar">
                          {photos ? (
                            <img
                              src={photos}
                              alt={artist.artist_name}
                              className="Organiser-img overlay-img"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                              <div className="first-letter-avatar">
                              {artist.artist_name?.charAt(0).toUpperCase() || "?"}
                             </div>
                          )}
                        </div>

                        <div className="Organiser-text">
                          <span className="org-name">{artist.artist_name || artist.profile_name || "Unknown Artist"}</span>
                          <span className="org-location">
                            {artist.main_cate_name && artist.sub_cate_name && artist.city_name && artist.country_name
                              ? `${artist.main_cate_name} | ${artist.sub_cate_name} | ${artist.city_name}, ${artist.country_name}`
                              : artist.main_cate_name || artist.sub_cate_name || artist.city_name || artist.country_name || ""}
                          </span>
                        </div>
                      </div>
                      {/* <button
                        className="follow-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleFollowFromList(artist, !isFollowed, () => {});
                        }}
                      >
                        {isFollowed ? "Following" : "Follow"}
                      </button> */}
                    </div>
                  );
                })
              ) : hasSearched ? (
                <div className="w-100 justify-content-center d-flex" style={{ marginTop: "16px" }}>
                  <span style={{ fontSize: "14px", color: "#666" }}>
                    {resultType === "filter"
                      ? "No artists found for the selected filters."
                      : "No artists found for the given search text."}
                  </span>
                </div>
              ) : null}
            </div>
          </main>
        </div>
      </div>

      {showLoginSnack && (
        <div className="snackbar-error">❗ {snackMsg || "Please login to follow this artist"}</div>
      )}
    </>
  );
}