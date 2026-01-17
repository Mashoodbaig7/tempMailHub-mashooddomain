import authContext from './AuthContext.js'
import { useEffect, useState } from 'react'

function AuthContextProvider({ children }) {
    let [isUser, setIsUser] = useState(null)
    let [loading, setLoading] = useState(true)

    useEffect(() => {
        // Check if user is logged in by checking localStorage
        const checkAuthStatus = () => {
            const token = localStorage.getItem('authToken')
            const storedUser = localStorage.getItem('user')
            
            if (token && storedUser) {
                try {
                    const user = JSON.parse(storedUser)
                    setIsUser(user)
                } catch (error) {
                    console.error('Error parsing user data:', error)
                    setIsUser(null)
                }
            } else {
                setIsUser(null)
            }
            setLoading(false)
        }

        checkAuthStatus()

        // Listen for storage changes (for login/logout updates)
        const handleStorageChange = () => {
            checkAuthStatus()
        }

        window.addEventListener('storage', handleStorageChange)
        
        // Custom event for same-tab updates
        window.addEventListener('authChange', handleStorageChange)

        return () => {
            window.removeEventListener('storage', handleStorageChange)
            window.removeEventListener('authChange', handleStorageChange)
        }
    }, [])

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100vh',
                fontSize: '24px',
                fontWeight: 'bold'
            }}>
                Loading...
            </div>
        )
    }

    return (
        <authContext.Provider value={isUser}>
            {children}
        </authContext.Provider>
    )
}

export default AuthContextProvider