import React from 'react';
import { GlobalOverlays } from './components/AppShell.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { BookDetailPage } from './pages/BookDetailPage.tsx';
import { DiscoverPage } from './pages/DiscoverPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ModerationPage } from './pages/ModerationPage.tsx';
import { MyLibraryPage } from './pages/MyLibraryPage.tsx';
import { ReaderHomePage } from './pages/ReaderHomePage.tsx';
import { ReaderProfilePage } from './pages/ReaderProfilePage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';

function RouterView() {
  const { currentPath } = useApp();

  const renderPage = () => {
    if (currentPath === '/' || currentPath === '') {
      return <LandingPage />;
    }
    if (currentPath === '/auth') {
      return <AuthPage />;
    }
    if (currentPath === '/home') {
      return <ReaderHomePage />;
    }
    if (currentPath === '/discover') {
      return <DiscoverPage />;
    }
    if (currentPath.startsWith('/books/')) {
      const bookId = decodeURIComponent(currentPath.slice('/books/'.length));
      return <BookDetailPage bookId={bookId} />;
    }
    if (currentPath === '/library') {
      return <MyLibraryPage />;
    }
    if (currentPath === '/profile') {
      return <ReaderProfilePage />;
    }
    if (currentPath.startsWith('/profile/')) {
      const userId = decodeURIComponent(currentPath.slice('/profile/'.length));
      return <ReaderProfilePage profileUserId={userId} />;
    }
    if (currentPath === '/settings') {
      return <SettingsPage />;
    }
    if (currentPath === '/moderation') {
      return <ModerationPage />;
    }
    return <LandingPage />;
  };

  return (
    <>
      {renderPage()}
      <GlobalOverlays />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}
