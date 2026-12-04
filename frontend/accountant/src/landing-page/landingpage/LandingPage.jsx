import React, { useContext } from 'react'
import './LandingPage.css'
import LandingPageTwo from '../landingPageTwo/LandingPageTwo'
import LandingPageThree from '../landingPageThree/LandingPageThree'
import LandingPageFour from '../landingPageFour/LandingPageFour'
import LandingPageFive from '../landingPageFive/LandingPageFive'
import HowItWorks from '../howitworks/HowItWorks'
import Faq from '../faq/Faq'
import WhyBookwise from '../whybookwise/WhyBookwise'
import InvoiceTemplates from '../templates/InvoiceTemplates'
import Comparison from '../comparison/Comparison'
import Pricing from '../pricing/Pricing'
import './LandingExtra.css'
import Landing_navbar from '../navbar/Landing_navbar'
import { Context } from '../../context/Context'
import Footer from '../footer/Footer'
import usePageMeta from '../shared/usePageMeta'

const LandingPage = () => {
    const { setShowLoginPopUp } = useContext(Context)
    usePageMeta({
<<<<<<< HEAD
        title: 'Bookwisely: GST Billing Software & Invoice Generator for India',
        description: 'Bookwisely (Bookwise) is GST billing software. Create GST invoices in under a minute from a WhatsApp message, a bill photo or your voice. Free to start, plans from ₹75 a month.',
=======
        title: 'GST Billing Software & Invoice Generator for India | Bookwisely',
        description: 'Create GST invoices in under a minute from a WhatsApp message, a bill photo or your voice. Free to start, plans from ₹30 a month. Built for Indian small businesses.',
>>>>>>> 96cfc3bd4246e3a78c6dcdc5182e6e2c016e52f6
        path: '/',
    })

    return (
        <>
            <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
            <main className="lp">
                <LandingPageTwo />
                <LandingPageThree />
                <WhyBookwise />
                <LandingPageFive />
                <InvoiceTemplates />
                <HowItWorks />
                <Comparison />
                <LandingPageFour />
                <Pricing />
                <Faq />
            </main>
            <Footer />
        </>
    )
}

export default LandingPage;
