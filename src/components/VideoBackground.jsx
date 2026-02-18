import React from 'react';

function VideoBackground() {
  return (
    <div className="video-background">
      <video 
        autoPlay 
        muted 
        loop 
        playsInline
        className="background-video"
      >
        <source 
          src="https://videos.pexels.com/video-files/3195386/3195386-sd_640_360_30fps.mp4" 
          type="video/mp4"
        />
        Your browser does not support the video tag.
      </video>
      <div className="video-overlay"></div>
    </div>
  );
}

export default VideoBackground;
