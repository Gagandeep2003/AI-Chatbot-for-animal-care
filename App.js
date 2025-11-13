import React, { useState, useEffect } from "react";
import axios from "axios";

// Replace with your actual API key
const PEXELS_API_KEY = process.env.REACT_APP_PEXELS_API_KEY;
console.log("PEXELS_API_KEY:", PEXELS_API_KEY); // Debugging check

function App() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [backgroundImage, setBackgroundImage] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [isSlideshowActive, setIsSlideshowActive] = useState(true);
  const [slideshowImages, setSlideshowImages] = useState([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  useEffect(() => {
    fetchSlideshowImages(); // Start slideshow on mount
  }, []);

  useEffect(() => {
    if (isSlideshowActive && slideshowImages.length > 0) {
      const interval = setInterval(() => {
        setCurrentImageIndex((prevIndex) => (prevIndex + 1) % slideshowImages.length);
        setBackgroundImage(slideshowImages[currentImageIndex]);
      }, 8000); // Change image every 3 seconds

      return () => clearInterval(interval);
    }
  }, [isSlideshowActive, slideshowImages, currentImageIndex]);

  // Fetch slideshow images
  const fetchSlideshowImages = async () => {
    try {
      const res = await axios.get(
        `https://api.pexels.com/v1/search?query=wildlife&per_page=10`,
        { headers: { Authorization: PEXELS_API_KEY } }
      );
      const images = res.data.photos.map((photo) => photo.src.landscape);
      setSlideshowImages(images);
      setBackgroundImage(images[0]);
    } catch (error) {
      console.error("Error fetching slideshow images:", error);
    }
  };

  // Fetch single animal image
  const fetchAnimalImage = async (query) => {
    try {
      const refinedQuery = `${query} animal -people -human`;
      const res = await axios.get(
        `https://api.pexels.com/v1/search?query=${refinedQuery}&per_page=5`,
        { headers: { Authorization: PEXELS_API_KEY } }
      );

      const animalImage = res.data.photos.find(photo => !photo.alt.toLowerCase().includes("person"));
      if (animalImage) setBackgroundImage(animalImage.src.landscape);
    } catch (error) {
      console.error("Error fetching image:", error);
    }
  };

  // Fetch video
  const fetchAnimalVideo = async (query) => {
    try {
      setVideoUrl("");

      const refinedQuery = `${query} animal -people -human`;
      const res = await axios.get(
        `https://api.pexels.com/videos/search?query=${refinedQuery}&per_page=5`,
        { headers: { Authorization: PEXELS_API_KEY } }
      );

      if (res.data.videos.length > 0) {
        setVideoUrl(res.data.videos[0].video_files.find(file => file.quality === "hd")?.link || res.data.videos[0].video_files[0].link);
      }
    } catch (error) {
      console.error("Error fetching video:", error);
    }
  };

  // Handle Search
  const handleChat = async () => {
    if (!message.trim()) {
      setIsSlideshowActive(true); // Restart slideshow if search is cleared
      return;
    }

    setIsSlideshowActive(false); // Stop slideshow when searching

    try {
      const res = await axios.post("http://localhost:5003/chat", { message });

      let textResponse = res.data.response || "No response received.";
      textResponse = textResponse
        .replace(/\*\*(.*?)\*\*/g, "<h3>$1</h3>") // Convert bold text to headings
        .replace(/\* (.*?)\n/g, "<li>$1</li>") // Convert bullet points to list items
        .replace(/\n\s*\n/g, "<br>") // Reduce excessive gaps
        .replace(/\n/g, " "); // Remove extra line breaks but keep spacing

      setResponse(textResponse);

      const words = message.toLowerCase().split(" ");
      const animals = ["dog", "cat", "lion", "tiger", "elephant", "rabbit", "horse", "fox", "deer", "bear", "wolf", "monkey", "leopard", "giraffe", "panda"];

      let animalName = words.find(word => animals.includes(word)) || "";
      let context = words.filter(word => !animals.includes(word)).join(" ");

      if (animalName) {
        fetchAnimalImage(animalName);
        fetchAnimalVideo(`${animalName} ${context.trim()}`);
      }
    } catch (error) {
      console.error("API Error:", error);
      setResponse("Error: Failed to get a response");
    }
  };

  return (
    <div
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        transition: "background-image 1.5s ease-in-out",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "#fff",
        textShadow: "2px 2px 4px rgba(0,0,0,0.8)",
        padding: "20px",
      }}
    >
      {/* Search Bar */}
      <div
        style={{
          position: "absolute",
          top: "25px",
          left: "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          background: "rgba(0, 0, 0, 0.5)",
          padding: "10px 20px",
          borderRadius: "8px",
        }}
      >
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleChat()}
          placeholder="Search for an animal..."
          style={{
            padding: "8px",
            fontSize: "16px",
            borderRadius: "5px",
            border: "none",
            outline: "none",
            width: "250px",
          }}
        />
        <button
          onClick={handleChat}
          style={{
            padding: "8px 15px",
            fontSize: "16px",
            cursor: "pointer",
            borderRadius: "5px",
            border: "none",
            background: "#ff9800",
            color: "#fff",
          }}
        >
          Search
        </button>
      </div>

      {/* Video Section */}
      {videoUrl && !isSlideshowActive && (
        <video
          controls
          autoPlay
          muted
          loop
          style={{
            width: "200px",
            height: "200px",
            borderRadius: "50%",
            border: "4px solid white",
            objectFit: "cover",
            marginTop: "80px",
            transition: "opacity 1s ease-in-out",
          }}
        >
          <source src={videoUrl} type="video/mp4" />
        </video>
      )}

      {/* Response Box */}
      {response && !isSlideshowActive && (
        <div
          style={{
            marginTop: "30px",
            background: "rgba(0, 0, 0, 0.7)",
            padding: "20px",
            borderRadius: "10px",
            maxWidth: "80%",
            textAlign: "left",
          }}
          dangerouslySetInnerHTML={{ __html: response }}
        />
      )}
    </div>
  );
}

export default App;
