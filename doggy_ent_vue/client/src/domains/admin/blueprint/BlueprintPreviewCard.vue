<script setup>
import { ArrowUpRight, ChevronRight, PawPrint } from '@lucide/vue'
import { computed } from 'vue'
import hero from '../../../assets/images/brand/labrador-pair-template.webp'
import campaign from '../../../assets/images/brand/campaign-black-lab-template.webp'
import chicken from '../../../assets/images/brand/galleries/chicken-pack-angle-v1.webp'
import beef from '../../../assets/images/brand/galleries/beef-pack-angle-v1.webp'
import lamb from '../../../assets/images/brand/galleries/lamb-pack-angle-v1.webp'
import google from '../../../assets/images/google-sign-in-button.png'

const props = defineProps({
  widget: { type: Object, required: true },
  page: { type: Object, required: true },
  selected: Boolean,
})
const formFiles = new Set([
  'CheckoutContactSection.vue', 'CheckoutShippingSection.vue', 'CheckoutDeliverySection.vue',
  'CheckoutPaymentSection.vue', 'CheckoutAuthModal.vue', 'AdminLoginView.vue',
  'AccountEntry.vue', 'AccountCreateView.vue', 'AccountForgotPasswordView.vue', 'AccountResetPasswordView.vue',
])
const kind = computed(() => {
  const { region, file } = props.widget
  const filename = file.split('/').at(-1)
  if (filename === 'PromoStrip.vue') return 'announcement'
  if (filename === 'CheckoutLayout.vue') return 'checkout-header'
  if (region === 'header' || region === 'footer' || region === 'navigation') return region
  if (['HeroSection.vue', 'StorefrontHero.vue'].includes(filename)) return 'hero'
  if (filename === 'ProductSpotlightSection.vue') return 'spotlight'
  if (filename === 'ProductCard.vue') return 'products'
  if (['CheckoutOrderSummary.vue', 'CommerceItemCard.vue'].includes(filename)) return 'summary'
  if (filename === 'CheckoutSubmitSection.vue') return 'submit'
  if (formFiles.has(filename)) return 'form'
  if (region === 'overlay') return 'alternate'
  return props.page.group === 'Admin' ? 'workspace' : 'panel'
})
const googleEntry = computed(() => props.widget.file.endsWith('/AccountEntry.vue'))
const heroImage = computed(() => props.page.id === 'campaign-detail' ? campaign : hero)
const productPhotos = [chicken, beef, lamb]
</script>

<template>
  <button type="button" class="preview-card" :class="`preview-${kind}`" :data-selected="selected || undefined">
    <img v-if="kind === 'hero'" class="preview-hero-img" :src="heroImage" alt="" loading="lazy" />
    <span v-if="kind === 'header' || kind === 'checkout-header' || kind === 'footer'" class="mini-brand">
      <span class="mini-paw" aria-hidden="true"><PawPrint :size="16" /></span>
      <span aria-hidden="true">Chase &amp; Evie Co.</span>
    </span>
    <span class="mini-title">{{ widget.title }}</span>
    <template v-if="kind === 'checkout-header'">
      <span class="mini-checkout-heading" aria-hidden="true">Checkout</span>
      <span class="mini-steps" aria-hidden="true"><span v-for="(step, index) in ['Contact', 'Shipping', 'Delivery', 'Payment']" :key="step"><i>{{ index + 1 }}</i>{{ step }}</span></span>
    </template>
    <span v-else-if="kind === 'hero'" class="mini-hero-copy" aria-hidden="true">
      <strong>{{ page.id === 'home' ? 'Chase & Evie Co.' : page.name }}</strong>
      <span v-if="page.id === 'home'" class="mini-action mini-action-gold">Shop the treats</span>
    </span>
    <span v-else-if="kind === 'spotlight'" class="mini-spotlight" aria-hidden="true">
      <img :src="chicken" alt="" loading="lazy" />
      <span class="mini-lines"><i /><i /><i class="mini-short" /><span class="mini-action mini-action-gold">View treat</span></span>
    </span>
    <span v-else-if="kind === 'products'" class="mini-products" aria-hidden="true">
      <span v-for="photo in productPhotos" :key="photo"><img :src="photo" alt="" loading="lazy" /><i /><i class="mini-short" /></span>
    </span>
    <span v-else-if="kind === 'form'" class="mini-lines" aria-hidden="true">
      <img v-if="googleEntry" class="mini-google" :src="google" alt="" loading="lazy" />
      <i class="mini-input" /><i class="mini-input" />
    </span>
    <span v-else-if="kind === 'summary'" class="mini-lines" aria-hidden="true">
      <span class="mini-summary-product"><img :src="chicken" alt="" loading="lazy" /><i /></span>
      <span class="mini-totals"><i /><i /><i class="mini-short" /></span>
    </span>
    <span v-else-if="kind === 'submit'" class="mini-action mini-action-gold" aria-hidden="true">Complete secure order</span>
    <span v-else-if="kind === 'navigation' || kind === 'workspace' || kind === 'panel'" class="mini-lines" aria-hidden="true">
      <i /><i class="mini-short" />
    </span>
    <component :is="widget.mapId ? ArrowUpRight : ChevronRight" :size="14" class="mini-arrow" aria-hidden="true" />
  </button>
</template>

<style scoped>
.preview-card {
  position:relative; display:grid; align-content:start; gap:8px; width:100%; min-height:48px;
  padding:12px 32px 12px 13px; border:1px solid #dad5cc; border-radius:7px;
  background:#fff; color:#522f23; text-align:start; overflow-wrap:anywhere; cursor:pointer;
}
.preview-card:hover, .preview-card[data-selected] { border-color:#305ab6; box-shadow:inset 0 0 0 1px #305ab6; }
.preview-card:focus-visible { outline:2px solid #305ab6; outline-offset:2px; }
.mini-title { font-size:13px; font-weight:700; line-height:1.35; }
.mini-arrow { position:absolute; inset:13px 11px auto auto; }
.mini-brand { display:flex; align-items:center; gap:6px; color:#263730; font-size:13px; font-weight:700; }
.mini-paw { display:grid; width:25px; height:25px; place-items:center; border-radius:50%; background:#f4dd64; color:#264579; }
.mini-checkout-heading { font-size:21px; font-weight:700; }
.mini-steps { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; color:#3f5148; font-size:11px; }
.mini-steps > span { display:flex; align-items:center; gap:5px; min-width:0; }
.mini-steps i { display:grid; place-items:center; flex:0 0 18px; height:18px; border-radius:50%; background:#e4eee7; font-style:normal; }
.preview-announcement { background:#eaf0f9; color:#264a92; text-align:center; }
.preview-header, .preview-footer, .preview-checkout-header { border-radius:0; border-inline:0; }
.preview-footer { padding-block:18px; background:#f2ebe0; }
.preview-hero { min-height:150px; isolation:isolate; border:0; padding:14px 32px 17px 14px; color:#fff; background:#293b32; }
.preview-hero-img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:70% center; z-index:-2; }
.preview-hero::before { content:''; position:absolute; inset:0; z-index:-1; background:#17211bb0; }
.mini-hero-copy { display:grid; gap:8px; align-content:center; min-height:86px; justify-items:start; }
.mini-hero-copy strong { font-size:19px; line-height:1.2; }
.mini-action { display:inline-flex; padding:5px 9px; border-radius:4px; max-width:100%; font-size:11px; font-weight:700; }
.mini-action-gold { background:#f4dd64; color:#573723; }
.mini-lines { display:grid; gap:7px; min-width:0; max-width:360px; }
.mini-lines i, .mini-products i { display:block; width:100%; height:4px; border-radius:2px; background:#deded6; }
.mini-lines .mini-short, .mini-products .mini-short { width:62%; }
.mini-lines .mini-input { height:17px; border:1px solid #cbd3cc; background:#f7f9f7; }
.mini-google { width:104px; max-width:100%; justify-self:center; }
.mini-spotlight, .mini-summary-product { display:grid; align-items:center; grid-template-columns:minmax(32px, 1fr) minmax(0, 1.6fr); gap:10px; }
.mini-spotlight img { width:100%; height:66px; border-radius:4px; object-fit:cover; }
.mini-summary-product { grid-template-columns:36px minmax(0, 1fr); }
.mini-summary-product img { width:36px; height:34px; object-fit:cover; border-radius:4px; }
.mini-totals { display:grid; gap:6px; border-top:1px solid #deded6; padding-top:7px; }
.mini-products { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px; }
.mini-products > span { display:grid; gap:5px; min-width:0; border:1px solid #e8e2d8; border-radius:5px; padding:4px; }
.mini-products img { width:100%; height:49px; border-radius:3px; object-fit:cover; }
.preview-alternate { background:#f6f5ef; }
.preview-navigation, .preview-workspace { border-color:#cad8d0; color:#24382f; }
.preview-navigation { background:#e7efe9; }
.preview-submit { justify-items:start; }
@container page-layout (min-width: 620px) {
  .preview-hero { min-height:200px; align-content:center; padding-left:24px; }
  .mini-hero-copy strong { font-size:25px; }
  .mini-steps { grid-template-columns:repeat(4,minmax(0,1fr)); }
  .mini-products img { height:105px; }
  .mini-spotlight img { height:108px; }
}
</style>
