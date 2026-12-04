import React, { lazy, Suspense, useContext } from 'react'
import './LandingPage.css'
import LandingPageTwo from '../landingPageTwo/LandingPageTwo'
import './LandingExtra.css'
import Landing_navbar from '../navbar/Landing_navbar'
import { Context } from '../../context/Context'
import usePageMeta from '../shared/usePageMeta'

// everything under the first screen loads separately, after the headline is already on screen
const BelowFold = lazy(() => import('./BelowFold'))

const LandingPage = () => {
    const { setShowLoginPopUp } = useContext(Context)
    usePageMeta({
        title: 'Bookwisely: Free GST Billing Software & Invoice Generator',
        description: 'Bookwisely is GST billing software. Create GST invoices in under a minute from a WhatsApp message, a bill photo or your voice. Free to start, plans from ₹75 a month.',
        path: '/',
    })

    return (
        <>
            <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
            <main className="lp">
                <LandingPageTwo />
            </main>
            <Suspense fallback={<div style={{ minHeight: '120vh' }} aria-hidden="true" />}>
                <BelowFold />
            </Suspense>
        </>
    )
}

export default LandingPage;
