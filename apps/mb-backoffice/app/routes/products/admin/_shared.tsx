import { json, redirect } from '@remix-run/node';
import {
  ProductEntity,
  ProductStatus,
  ProductStockStatus,
} from '~/services/entities';
import {
  createProduct,
  publishProduct,
  updateProduct,
  updateProductImage,
} from '~/services/product.service';
import {
  deleteTempPublicImage,
  isUploadedImage,
  saveTempPublicImage,
} from '~/services/temp-image.service';
import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';

export type CreateActionData = {
  validationErrors?:
    | {
        name: null | string;
        country: null | string;
        stockStatus: null | string;
      }
    | undefined;
  didUpdate?: boolean | undefined;
  updateMessage?: string | undefined;
};

const validate = (values: any) => {
  return {
    country: values.country ? null : 'Country is required',
    name: values.name?.trim().length ? null : 'Name is required',
    stockStatus: values.stockStatus ? null : 'Stock status is required',
  };
};

export const updateAction = async (values: any) => {
  const validationErrors = validate(values);

  if (Object.values(validationErrors).some((errorMessage) => errorMessage)) {
    console.error('Errors in form', validationErrors);
    return json<CreateActionData>({ validationErrors });
  }

  const data: Partial<ProductEntity> = {
    name: values.name as string,
    productCode: values.productCode as string | null,
    coffee_country: values.country as string | null,
    stockStatus: values.stockStatus as ProductStockStatus,
    stockInitial: +values.stockInitial,
    stockRemaining: +values.stockRemaining,
    infoLink: values.infoLink as string | null,
    internalNote: values.internalNote as string | null,
    coffee_labelsPrinted: values.labelsPrinted === 'on',
    coffee_beanType: values.beanType as string | null,
    coffee_processType: values.processType as string | null,
    coffee_cuppingScore: values.cuppingScore
      ? +values.cuppingScore
      : null,
    retailPrice: values.regularPrice as string | null,
    purchasePrice: +values.purchasePrice as number | null,
    description: values.description as string | null,
    wooProductId: +values.wooProductId,
  };

  const result = await updateProduct(+values.id, data);

  if (result.kind !== 'success') {
    console.error('Failed to update product', result.error);
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: 'Failed to update product',
    });
  }

  return json<CreateActionData>({
    didUpdate: true,
    updateMessage: 'Product was updated',
  });
};

export const uploadImageAction = async (
  request: Request,
  formData: FormData
) => {
  const id = formData.get('id');
  const image = formData.get('image');

  if (!id || typeof id !== 'string') {
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: 'Product id is missing',
    });
  }

  if (!isUploadedImage(image) || image.size === 0) {
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: 'Select an image to upload',
    });
  }

  const saved = await saveTempPublicImage(image);
  if (saved.kind !== 'success') {
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: saved.error,
    });
  }

  const publicUrl = `${new URL(request.url).origin}/tmp-uploads/${
    saved.filename
  }`;

  try {
    const result = await updateProductImage(+id, publicUrl);

    if (result.kind !== 'success') {
      console.error('Failed to update product image', result.error);
      return json<CreateActionData>({
        didUpdate: false,
        updateMessage: result.error || 'Failed to set image on product',
      });
    }

    return json<CreateActionData>({
      didUpdate: true,
      updateMessage: 'Image was added to the product',
    });
  } finally {
    await deleteTempPublicImage(saved.filename);
  }
};

export const publishAction = async (values: { id: string }) => {
  const result = await publishProduct(+values.id, true);

  if (result.kind !== 'success') {
    console.error('Failed to publish product', result.error);
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: result.error || 'Failed to publish product in webshop',
    });
  }

  return json<CreateActionData>({
    didUpdate: true,
    updateMessage: 'Coffee was published in webshop',
  });
};

export const unpublishAction = async (values: { id: string }) => {
  const result = await publishProduct(+values.id, false);

  if (result.kind !== 'success') {
    console.error('Failed to unpublish product', result.error);
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: result.error || 'Failed to unpublish product from webshop',
    });
  }

  return json<CreateActionData>({
    didUpdate: true,
    updateMessage: 'Coffee was unpublished from webshop',
  });
};

export const createAction = async (values: any) => {
  const validationErrors = validate(values);

  if (Object.values(validationErrors).some((errorMessage) => errorMessage)) {
    console.error('Errors in form', validationErrors);
    return json<CreateActionData>({
      validationErrors: {
        ...validationErrors,
      },
    });
  }

  const data: Partial<ProductEntity> = {
    status: ProductStatus.DRAFT,
    category: 'coffee',

    productCode: values.productCode as string | null,
    coffee_country: values.country as string | null,
    name: values.name as string,
    stockStatus: values.stockStatus as ProductStockStatus,

    description: '',
    stockInitial: 0,
    stockRemaining: 0,
    coffee_processType: 'washed',
  };

  let result = await createProduct(data);

  if (result.kind !== 'success') {
    return json<CreateActionData>({
      didUpdate: false,
      updateMessage: 'Failed to create product',
    });
  }

  return redirect(`/products`);
};

export const renderStockStatus = (
  status: ProductStockStatus = ProductStockStatus.ON_BACKORDER,
  isDisabled = false,
  onChange?: (value: ProductStockStatus) => void
) => {
  return (
    <FormControl sx={{ m: 1 }}>
      <InputLabel id={`product-stock-status`}>Stock status*</InputLabel>
      <Select
        disabled={isDisabled}
        labelId={`product-stock-status`}
        name={`stockStatus`}
        value={status}
        onChange={(e) => onChange?.(e.target.value as ProductStockStatus)}
        sx={{ minWidth: 250 }}
        size="small"
      >
        <MenuItem value={ProductStockStatus.ON_BACKORDER}>
          On backorder
        </MenuItem>
        <MenuItem value={ProductStockStatus.IN_TRANSIT}>In transit</MenuItem>
        <MenuItem value={ProductStockStatus.IN_STOCK}>In stock</MenuItem>
        <MenuItem value={ProductStockStatus.OUT_OF_STOCK}>
          {' '}
          Out of stock
        </MenuItem>
      </Select>
    </FormControl>
  );
};

export const renderCountries = (
  country: string = 'Colombia',
  onChange?: (value: string) => void
) => {
  return (
    <FormControl sx={{ m: 1 }}>
      <InputLabel id={`product-country`}>Country*</InputLabel>
      <Select
        labelId={`product-country`}
        name={`country`}
        value={country}
        onChange={(e) => onChange?.(e.target.value as string)}
        // displayEmpty
        sx={{ minWidth: 250 }}
        size="small"
      >
        <MenuItem value={'Colombia'}>Colombia</MenuItem>
        <MenuItem value={'Costa Rica'}>Costa Rica</MenuItem>
        <MenuItem value={'Ecuador'}>Ecuador</MenuItem>
        <MenuItem value={'El Salvador'}>El Salvador</MenuItem>
        <MenuItem value={'Etiopia'}>Etiopia</MenuItem>
        <MenuItem value={'Guatemala'}>Guatemala</MenuItem>
        <MenuItem value={'Honduras'}>Honduras</MenuItem>
        <MenuItem value={'Indonesia'}>Indonesia</MenuItem>
        <MenuItem value={'Kenya'}>Kenya</MenuItem>
        <MenuItem value={'Nicaragua'}>Nicaragua</MenuItem>
        <MenuItem value={'Peru'}>Peru</MenuItem>
        <MenuItem value={'Rwanda'}>Rwanda</MenuItem>
        <MenuItem value={'Tanzania'}>Tanzania</MenuItem>
        <MenuItem value={'Uganda'}>Uganda</MenuItem>
        <MenuItem value={'Venezuela'}>Venezuela</MenuItem>
      </Select>
    </FormControl>
  );
};
