import React, { createContext, useState, useEffect } from 'react';

export const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState('light');
    const [hasNeonTheme, setHasNeonTheme] = useState(false);

    useEffect(() => {
        const savedTheme = localStorage.getItem('theme');
        const savedHasNeonTheme = localStorage.getItem('hasNeonTheme');
        if (savedTheme) {
            setTheme(savedTheme);
        }
        if (savedHasNeonTheme) {
            setHasNeonTheme(JSON.parse(savedHasNeonTheme));
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    };

    const toggleNeonTheme = () => {
        const newTheme = theme === 'neon' ? 'light' : 'neon';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    };

    const unlockNeonTheme = () => {
        setHasNeonTheme(true);
        localStorage.setItem('hasNeonTheme', 'true');
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, hasNeonTheme, unlockNeonTheme, toggleNeonTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};