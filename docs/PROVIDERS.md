# Radio Providers

## Primary: Radio Browser

- **Website**: https://www.radio-browser.info/
- **API**: https://api.radio-browser.info/
- **Implementation**: `src/services/providers/RadioBrowserProvider.ts`
- **Features**: Full station search, country/language/tag filtering, geolocated stations, click reporting, multi-server failover, and exponential backoff retries.

## Secondary (Optional): Radio Garden

- **Website**: https://radio.garden/
- **Implementation**: `src/services/providers/RadioGardenProvider.ts`
- **Status**: Undocumented third-party API. Isolated with short timeouts (4s) and graceful fallback so any upstream change or CORS block never affects Tiya Radio.
