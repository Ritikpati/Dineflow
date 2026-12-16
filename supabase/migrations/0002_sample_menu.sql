insert into food_items (name, description, price, category_id)
select v.name, v.info, v.price, c.id from (values
  ('Paneer Tikka','Grilled cottage cheese with spices',220,'Starters'),
  ('Chicken Biryani','Fragrant basmati rice with chicken',280,'Biryani'),
  ('Masala Dosa','Crisp dosa with potato filling',120,'South Indian'),
  ('Butter Naan','Soft tandoor bread',50,'North Indian'),
  ('Veg Noodles','Stir-fried noodles',160,'Chinese'),
  ('Gulab Jamun','Two pieces, served warm',90,'Desserts'),
  ('Mango Lassi','Chilled yoghurt drink',80,'Beverages')
) v(name, info, price, cat) join food_categories c on c.category_name = v.cat;
