import ProductApi from "#lib/api/product_api.ts";
import ProductCategoryApi from "#lib/api/product_category_api.ts";

import CheckHelper from "#lib/helpers/check_helper.ts";
import FormatterHelper from "#lib/helpers/formatter_helper.ts";
import HashHelper from "#lib/helpers/hash_helper.ts";

import { blockCard, unblockCard } from "#lib/utils/block_ui.ts";
import { loadElementDateFlatpickr } from "#lib/utils/flatpickr.ts";
import { notifyDanger, notifySuccess } from "#lib/utils/izi_toast.ts";
import { loadElementSelect2Modal } from "#lib/utils/select2.ts";

async function fetchProductCategory() {
  let payload = {
    isPaginate: false,
    page: 1,
    perPage: 10,
    orderBy: "name",
    orderType: "asc",
  };

  let response = await ProductCategoryApi.getProductCategory(payload);

  return response;
}

async function fetchData(request: Record<any, any>) {
  let filterPayload: Record<any, any> = {};

  if (CheckHelper.isset(request.filter.productCategoryId)) {
    let productCategoryId = HashHelper.decrypt(request.filter.productCategoryId);

    filterPayload.product_category_id = String(productCategoryId);
  }

  if (CheckHelper.isset(request.filter.name)) {
    filterPayload.name = request.filter.name;
  }

  if (CheckHelper.isset(request.filter.price)) {
    let price = FormatterHelper.convertToInteger(request.filter.price);

    filterPayload.price = price;
  }

  if (CheckHelper.isset(request.filter.publishedDate)) {
    filterPayload.published_date = request.filter.publishedDate;
  }

  let payload = {
    isPaginate: true,
    page: request.page,
    perPage: request.perPage,
    orderBy: request.orderBy,
    orderType: request.orderType,
    ...(Object.keys(filterPayload).length > 0 && {
      filter: filterPayload,
    }),
  };

  let response = await ProductApi.getProduct(payload);

  return response;
}

async function deleteData(hashId: string) {
  let productId = HashHelper.decrypt(hashId);

  let payload = {
    productId: productId,
  };

  blockCard();

  let response = await ProductApi.deleteProduct(payload);

  unblockCard();

  if (response.status) {
    notifySuccess(response.message);
  } else {
    notifyDanger(response.message);
  }
}

function productCategorySelect2(tableRequest: Record<any, any>) {
  let jQuery = window.jQuery;
  let filterProductCategoryIdElement = jQuery("#filterProductCategoryId");

  loadElementSelect2Modal(filterProductCategoryIdElement);

  filterProductCategoryIdElement.on("change", () => {
    tableRequest.filter.productCategoryId = filterProductCategoryIdElement.val() ?? "";
  });
}

function publishedDateFlatpickr(tableRequest: Record<any, any>) {
  let jQuery = window.jQuery;
  let publishedDateElement = jQuery("#filterPublishedDate");

  loadElementDateFlatpickr(publishedDateElement);

  publishedDateElement.on("change", () => {
    tableRequest.filter.publishedDate = publishedDateElement.val() ?? "";
  });
}

export { fetchProductCategory, fetchData, deleteData, productCategorySelect2, publishedDateFlatpickr };
