import { configureStore } from "@reduxjs/toolkit";
import authSlice from './authSlice.js';

const store = configureStore({
    reducer: {
        authSlice,
    }
})

export default store;
export type AppStore = typeof store
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

// // app/hooks.ts
// import { useDispatch, useSelector } from 'react-redux'
// import type { AppDispatch, RootState } from './store'

// export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
// export const useAppSelector = useSelector.withTypes<RootState>()   