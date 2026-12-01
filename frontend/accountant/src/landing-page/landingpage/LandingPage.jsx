import React, { useContext } from 'react'
import './LandingPage.css'
import LandingPageTwo from '../landingPageTwo/LandingPageTwo'
import LandingPageThree from '../landingPageThree/LandingPageThree'
import LandingPageFour from '../landingPageFour/LandingPageFour'
import LandingPageFive from '../landingPageFive/LandingPageFive'
import HowItWorks from '../howitworks/HowItWorks'
import Faq from '../faq/Faq'
import Cta from '../cta/Cta'
import Landing_navbar from '../navbar/Landing_navbar'
import { Context } from '../../context/Context'
import Footer from '../footer/Footer'

const LandingPage = () => {
    const { setShowLoginPopUp } = useContext(Context)

    return (
        <>
            <Landing_navbar setShowLoginPopUp={setShowLoginPopUp} />
            <main className="lp">
                <LandingPageTwo />
                <LandingPageThree />
                <LandingPageFive />
                <HowItWorks />
                <LandingPageFour />
                <Faq />
                <Cta />
            </main>
            <Footer />
        </>
    )
}

export default LandingPage;
