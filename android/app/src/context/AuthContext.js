export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [userToken, setUserToken] = useState(null);
    const [userRole, setUserRole] = useState(null); // 'passenger' or 'driver'

    const login = (token, role) => {
        setUserToken(token);
        setUserRole(role);
    };

    return (
        <AuthContext.Provider value={{ userToken, userRole, login }}>
            {children}
        </AuthContext.Provider>
    );
};