import { createContext, useContext } from 'react';

export const PropertyContext = createContext(null);
export const useProperty = () => useContext(PropertyContext);
