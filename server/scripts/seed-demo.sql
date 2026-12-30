DO $seed$
DECLARE
  owner_id integer;
  visa_id integer;
  mc_id integer;
  visa_batch integer;
  mc_batch integer;
  receipts_batch integer;
BEGIN
  IF current_database() <> 'receipt_reconciler_dev' THEN
    RAISE EXCEPTION 'Select receipt_reconciler_dev before seeding.';
  END IF;
  PERFORM set_config('search_path', 'public', true);
  PERFORM pg_advisory_xact_lock(71001);

  -- This receipt batch is a marker for this atomic demo seed.
  IF EXISTS (SELECT 1 FROM import_batch WHERE kind = 'receipts'
             AND file_sha256 = encode(sha256(convert_to('postbird-demo-v1-receipts','UTF8')), 'hex')) THEN
    RAISE NOTICE 'Demo data already exists.';
    RETURN;
  END IF;

  INSERT INTO realtor(name) VALUES ('Postbird Demo Realtor') RETURNING id INTO owner_id;
  INSERT INTO card_account(realtor_id,label) VALUES (owner_id,'Demo Visa') RETURNING id INTO visa_id;
  INSERT INTO card_account(realtor_id,label) VALUES (owner_id,'Demo Mastercard') RETURNING id INTO mc_id;

  -- Synthetic batches use deterministic demo hashes. No CSV is read here.
  INSERT INTO import_batch(kind,card_account_id,filename,file_sha256)
  VALUES ('statement',visa_id,'demo-visa.csv',encode(sha256(convert_to('postbird-demo-v1-visa','UTF8')),'hex'))
  RETURNING id INTO visa_batch;
  INSERT INTO import_batch(kind,card_account_id,filename,file_sha256)
  VALUES ('statement',mc_id,'demo-mastercard.csv',encode(sha256(convert_to('postbird-demo-v1-mc','UTF8')),'hex'))
  RETURNING id INTO mc_batch;
  INSERT INTO import_batch(kind,filename,file_sha256)
  VALUES ('receipts','demo-receipts.csv',encode(sha256(convert_to('postbird-demo-v1-receipts','UTF8')),'hex'))
  RETURNING id INTO receipts_batch;

  INSERT INTO card_transaction(batch_id,posted_on,description,vendor_key,amount_cents) VALUES
    (visa_batch,'2026-11-02','Oak Print','oak print',2500),
    (visa_batch,'2026-11-03','Lake Parking','lake parking',800),
    (mc_batch,'2026-11-03','Lake Parking','lake parking',800),
    (mc_batch,'2026-11-04','Fern Signs','fern signs',6400),
    (mc_batch,'2026-11-05','Fern Signs','fern signs',-1200);
  INSERT INTO receipt(batch_id,issued_on,vendor,amount_cents,card_account_id) VALUES
    (receipts_batch,'2026-11-02','Oak Print',2500,visa_id),
    (receipts_batch,'2026-11-03','Lake Parking',800,NULL),
    (receipts_batch,'2026-11-04','Fern Signs',6400,mc_id),
    (receipts_batch,'2026-11-05','Fern Signs',-1200,mc_id),
    (receipts_batch,'2026-11-06','Harbor Copy',1950,NULL);
END;
$seed$;
