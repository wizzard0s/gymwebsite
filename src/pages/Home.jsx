import React from 'react';
import VideoBackground from '../components/VideoBackground';
import ContentScroll from '../components/ContentScroll';
import '../styles/App.css';

function Home() {
  return (
    <div className="app">
      <VideoBackground />
      <ContentScroll />
    </div>
  );
}

export default Home;
