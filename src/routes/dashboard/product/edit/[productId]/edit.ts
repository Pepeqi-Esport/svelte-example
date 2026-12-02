import { DateTime } from "luxon";

import ProductCategoryApi from "#lib/api/product_category_api.ts";

import ProductApi from "#lib/api/product_api.ts";

import FormatterHelper from "#lib/helpers/formatter_helper.ts";
import HashHelper from "#lib/helpers/hash_helper.ts";

import { blockCard, unblockCard } from "#lib/utils/block_ui.ts";
import { loadElementDropify } from "#lib/utils/dropify.ts";
import { loadElementDateFlatpickr } from "#lib/utils/flatpickr.ts";
import { notifyDanger, notifySuccess } from "#lib/utils/izi_toast.ts";
import { loadElementQuill } from "#lib/utils/quill.ts";
import { loadElementSelect2 } from "#lib/utils/select2.ts";
import CheckHelper from "#lib/helpers/check_helper.ts";

function validateForm(form: Record<any, any>) {
  let editFormDocumentElement = document.getElementById("editForm");

  let fv = FormValidation.formValidation(editFormDocumentElement, {
    fields: {
      productCategoryId: {
        validators: {
          notEmpty: {
            message: "Pilih kategori terlebih dahulu !",
          },
        },
      },

      name: {
        validators: {
          notEmpty: {
            message: "Nama tidak boleh kosong !",
          },
        },
      },

      description: {
        validators: {
          callback: {
            callback: function (selector: any, validator: any, abort: any) {
              let jQuery = window.jQuery;
              let descriptionElement = jQuery("#description");

              jQuery(".ql-toolbar").removeClass("border-danger border-2");
              jQuery(".ql-container").removeClass("border-danger border-2");

              if (descriptionElement.val() == "" || descriptionElement.val() == "<p><br></p>") {
                jQuery(".ql-toolbar").addClass("border-danger border-2");
                jQuery(".ql-container").addClass("border-danger border-2");

                return {
                  valid: false,
                  message: "Deskripsi tidak boleh kosong !",
                };
              }

              return {
                valid: true,
              };
            },
          },
        },
      },

      price: {
        validators: {
          notEmpty: {
            message: "Harga tidak boleh kosong !",
          },
        },
      },

      publishedDate: {
        validators: {
          callback: {
            callback: function () {
              let jQuery = window.jQuery;
              let publishedDateElement = jQuery("#publishedDate");
              let nextElement = publishedDateElement.next();

              nextElement.removeClass("is-invalid");

              if (publishedDateElement.val() == "") {
                nextElement.addClass("is-invalid");

                return {
                  valid: false,
                  message: "Tanggal Diterbitkan tidak boleh kosong !",
                };
              }

              return {
                valid: true,
              };
            },
          },
        },
      },
    },
    plugins: {
      bootstrap5: new FormValidation.plugins.Bootstrap5({
        eleValidClass: "",
        rowSelector: ".mb-3",
      }),
      defaultSubmit: new FormValidation.plugins.DefaultSubmit(),
      trigger: new FormValidation.plugins.Trigger(),
      submitButton: new FormValidation.plugins.SubmitButton(),
    },
    init: (instance: { on: (event: string, handler: (e: { element: HTMLElement; messageElement: HTMLElement }) => void) => void }) => {
      instance.on("plugins.message.placed", function (e) {
        if (e.element.parentElement?.classList.contains("input-group")) {
          e.element.parentElement.insertAdjacentElement("afterend", e.messageElement);
        }
      });
    },
  }).on("core.form.valid", async function () {
    Swal.fire({
      icon: "question",
      text: "Apakah Anda yakin ingin menyimpan data ini ?",
      showCancelButton: true,
      buttonsStyling: false,
      reverseButtons: true,
      customClass: {
        confirmButton: "btn btn-primary",
        cancelButton: "btn btn-secondary",
      },
      confirmButtonText: "Simpan",
      cancelButtonText: "Batal",
    }).then(async (result: any) => {
      if (result.isConfirmed) {
        blockCard();

        let productId = HashHelper.decrypt(form.productId);
        let productCategoryId = HashHelper.decrypt(form.productCategoryId);
        let price = FormatterHelper.convertToInteger(form.price);

        let publishedDateDateTime = DateTime.fromFormat(form.publishedDate, "yyyy-MM-dd");

        if (!publishedDateDateTime.isValid) {
          publishedDateDateTime = DateTime.fromFormat(form.publishedDate, "yyyy-MM-dd");
        }

        let publishedDate = publishedDateDateTime.toFormat("yyyy-MM-dd");

        let result = await ProductApi.updateProduct({
          productId: productId,
          productCategoryId: productCategoryId,
          name: form.name,
          description: form.description,
          price: price,
          publishedDate: publishedDate,
          ...(CheckHelper.isset(form.photoFile) && {
            photoFile: form.photoFile,
          }),
        });

        unblockCard();

        if (result.status) {
          notifySuccess(result.message);
        } else {
          notifyDanger(result.message);
        }
      }
    });
  });

  let jQuery = window.jQuery;

  let productCategoryIdElement = jQuery("#productCategoryId");
  loadElementSelect2(productCategoryIdElement);
  productCategoryIdElement.on("change.select2", () => {
    form.productCategoryId = productCategoryIdElement.val() ?? "";

    fv.revalidateField("productCategoryId");
  });

  let quillElement = loadElementQuill("#description-editor");

  if (form.description) {
    quillElement.clipboard.dangerouslyPasteHTML(form.description);
  }

  quillElement.on("text-change", () => {
    let value = quillElement.root.innerHTML;
    form.description = value;

    fv.revalidateField("description");
  });

  let publishedDateElement = jQuery("#publishedDate");
  loadElementDateFlatpickr(publishedDateElement);
  publishedDateElement.on("change", () => {
    form.publishedDate = String(publishedDateElement.val() ?? "");

    fv.revalidateField("publishedDate");
  });

  let photoFileElement = jQuery("#photoFile");
  loadElementDropify(photoFileElement);
  photoFileElement.on("change", () => {
    let input = photoFileElement.get(0) as HTMLInputElement | undefined;
    form.photoFile = input?.files?.[0] ?? null;

    fv.revalidateField("photoFile");
  });
}

async function fetchProductCategory() {
  let payload = {
    isPaginate: false,
    page: 1,
    perPage: 10,
    orderBy: "name",
    orderType: "asc",
  };

  return await ProductCategoryApi.getProductCategory(payload);
}

async function fetchData(hashId: string) {
  let productId = HashHelper.decrypt(hashId);

  let payload = {
    productId: productId,
  };

  return await ProductApi.detailProduct(payload);
}

export { validateForm, fetchProductCategory, fetchData };
