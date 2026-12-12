import { jsonOk } from './_shared';

export const onRequestGet: PagesFunction = async () => {
  return jsonOk({
    status: 'ok',
    service: 'tiya-radio-api',
    timestamp: new Date().toISOString(),
  });
};
