// Fills the ad spots on the pages the build writes from the results (see templates/draw.html). Only the draw pages
// have one; on the other pages that share the template, this finds none and does nothing.
import { setUpAds } from './ads.js'

setUpAds()
