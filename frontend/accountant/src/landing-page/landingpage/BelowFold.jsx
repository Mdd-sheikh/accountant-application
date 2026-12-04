import React, { useEffect } from 'react'
import LandingPageThree from '../landingPageThree/LandingPageThree'
import LandingPageFour from '../landingPageFour/LandingPageFour'
import LandingPageFive from '../landingPageFive/LandingPageFive'
import HowItWorks from '../howitworks/HowItWorks'
import Faq from '../faq/Faq'
import WhyBookwise from '../whybookwise/WhyBookwise'
import InvoiceTemplates from '../templates/InvoiceTemplates'
import Comparison from '../comparison/Comparison'
import Pricing from '../pricing/Pricing'
import Footer from '../footer/Footer'
import AtAGlance from '../../components/AtAGlance'
import FlowStack from '../flowstack/FlowStack'

/**
 * Everything under the first screen of the home page. It loads as its own chunk so the first screen
 * (navbar + headline) can appear without waiting for this code.
 */
const BelowFold = () => {
    // a link such as #how-it-works may have been clicked before this part existed: scroll to it now
    useEffect(() => {
        const id = decodeURIComponent(window.location.hash.slice(1))
        if (id) document.getElementById(id)?.scrollIntoView()
    }, [])

    return (
        <>
            <main className="lp lp-below">
                <AtAGlance definition={false} />
                <LandingPageThree />
                <WhyBookwise />
                <LandingPageFive />
                <FlowStack />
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

export default BelowFold
